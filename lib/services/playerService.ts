import { ConflictError, GameRuleError, NotFoundError } from "@/lib/errors";
import { normalizeName, uniqueName } from "@/lib/game/names";
import type { Player, Room } from "@/lib/game/types";
import { logger } from "@/lib/logger";
import type { ServiceDeps } from "./deps";

/** Two guests joining with the same name at the same instant can collide; retry picks the next suffix. */
const MAX_JOIN_ATTEMPTS = 3;

export function createPlayerService({ repos, notifier }: ServiceDeps) {
  async function createWithUniqueName(room: Room, name: string): Promise<Player> {
    for (let attempt = 1; attempt <= MAX_JOIN_ATTEMPTS; attempt += 1) {
      const existing = await repos.players.listByRoom(room.id);
      try {
        return await repos.players.create(room.id, uniqueName(name, existing.map((p) => p.name)));
      } catch (error) {
        if (!(error instanceof ConflictError)) throw error;
      }
    }
    throw new ConflictError("Ese nombre está muy solicitado, intenta otra vez");
  }

  return {
    async join(code: string, rawName: string): Promise<Player> {
      const name = normalizeName(rawName);
      const room = await repos.rooms.getByCode(code);
      if (room.status === "finished") throw new GameRuleError("El juego ya terminó");
      const player = await createWithUniqueName(room, name);
      notifier.roomChanged(room.id);
      logger.info("player joined", { roomId: room.id, playerId: player.id });
      return player;
    },

    async kick(code: string, playerId: string): Promise<void> {
      const room = await repos.rooms.getByCode(code);
      const player = await repos.players.getById(playerId);
      if (player.room_id !== room.id) throw new NotFoundError("El jugador no está en esta sala");
      await repos.players.update(player.id, { active: false });
      notifier.roomChanged(room.id);
      logger.info("player kicked", { roomId: room.id, playerId });
    },
  };
}

export type PlayerService = ReturnType<typeof createPlayerService>;
