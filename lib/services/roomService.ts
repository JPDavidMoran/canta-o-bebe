import { ConflictError } from "@/lib/errors";
import { generateRoomCode } from "@/lib/game/roomCode";
import { SEED_PROMPTS } from "@/lib/game/seedPrompts";
import type { Room, RouletteMode } from "@/lib/game/types";
import { logger } from "@/lib/logger";
import type { ServiceDeps } from "./deps";

const MAX_CODE_ATTEMPTS = 5;

export interface RoomSettings {
  roulette_mode?: RouletteMode;
  vote_seconds?: number;
}

export function createRoomService({ repos, rng, notifier }: ServiceDeps) {
  async function createWithUniqueCode(): Promise<Room> {
    for (let attempt = 1; attempt <= MAX_CODE_ATTEMPTS; attempt += 1) {
      try {
        return await repos.rooms.create(generateRoomCode(rng));
      } catch (error) {
        if (!(error instanceof ConflictError)) throw error;
      }
    }
    throw new ConflictError("No se pudo generar un código de sala libre, intenta otra vez");
  }

  return {
    async createRoom(): Promise<Room> {
      const room = await createWithUniqueCode();
      const seeds = SEED_PROMPTS.map((seed) => ({ room_id: room.id, type: seed.type, text: seed.text, author_id: null }));
      await repos.prompts.createMany(seeds);
      logger.info("room created", { roomId: room.id, code: room.code, seededPrompts: seeds.length });
      return room;
    },

    async updateSettings(code: string, settings: RoomSettings): Promise<Room> {
      const room = await repos.rooms.getByCode(code);
      const updated = await repos.rooms.update(room.id, settings);
      notifier.roomChanged(room.id);
      return updated;
    },

    async finish(code: string): Promise<Room> {
      const room = await repos.rooms.getByCode(code);
      const finished = await repos.rooms.update(room.id, { status: "finished" });
      notifier.roomChanged(room.id);
      return finished;
    },

    /** Clears rounds and counters; keeps players and ideas (README §3.5). */
    async reset(code: string): Promise<void> {
      const room = await repos.rooms.getByCode(code);
      await repos.rooms.update(room.id, { status: "lobby", cycle: 1, current_round_id: null });
      await repos.rounds.removeByRoom(room.id);
      await repos.players.resetForNewGame(room.id);
      await repos.prompts.resetUsed(room.id);
      await repos.rooms.touch(room.id);
      notifier.roomChanged(room.id);
      logger.info("room reset", { roomId: room.id });
    },
  };
}

export type RoomService = ReturnType<typeof createRoomService>;
