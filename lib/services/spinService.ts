import { ConflictError, GameRuleError } from "@/lib/errors";
import { chooseRoundType } from "@/lib/game/chooseRoundType";
import { pickPlayer } from "@/lib/game/pickPlayer";
import { pickPrompt } from "@/lib/game/pickPrompt";
import { initialRoundTiming } from "@/lib/game/timing";
import { isOpenRound, type Room, type Round, type SpinKind } from "@/lib/game/types";
import { logger } from "@/lib/logger";
import { commitPlayerPick, commitPromptPick } from "./commitPicks";
import type { ServiceDeps } from "./deps";

const ROUND_IN_PROGRESS = "Hay una ronda en curso: ciérrala o sáltala primero";

/** The single server-side place where a round's player and idea are chosen (README §4). */
export function createSpinService({ repos, rng, now, notifier }: ServiceDeps) {
  async function assertNoOpenRound(room: Room): Promise<void> {
    if (!room.current_round_id) return;
    const current = await repos.rounds.getById(room.current_round_id);
    if (isOpenRound(current)) throw new ConflictError(ROUND_IN_PROGRESS);
  }

  async function createRound(room: Room, kind: SpinKind) {
    const type = chooseRoundType(kind, rng);
    const [players, prompts] = await Promise.all([repos.players.listByRoom(room.id), repos.prompts.listByRoom(room.id)]);
    const promptPick = pickPrompt(prompts, type, rng);
    const playerPick = type === "reto" ? pickPlayer(players, room.roulette_mode, rng) : null;
    const round = await repos.rounds.create({
      room_id: room.id,
      type,
      prompt_id: promptPick.chosen.id,
      target_player_id: playerPick?.chosen.id ?? null,
      ...initialRoundTiming(type, now(), room.vote_seconds),
    });
    return { round, promptPick, playerPick };
  }

  return {
    async spin(code: string, kind: SpinKind): Promise<Round> {
      const room = await repos.rooms.getByCode(code);
      if (room.status === "finished") throw new GameRuleError("El juego ya terminó");
      await assertNoOpenRound(room);
      const { round, promptPick, playerPick } = await createRound(room, kind);
      if (!(await repos.rooms.setCurrentRoundIfUnchanged(room.id, room.current_round_id, round.id))) {
        await repos.rounds.remove(round.id);
        throw new ConflictError(ROUND_IN_PROGRESS);
      }
      await commitPromptPick(repos, room.id, round.type, promptPick);
      if (playerPick) await commitPlayerPick(repos, room, playerPick);
      if (room.status === "lobby") await repos.rooms.update(room.id, { status: "playing" });
      notifier.roomChanged(room.id);
      logger.info("round started", { roomId: room.id, roundId: round.id, type: round.type });
      return round;
    },
  };
}

export type SpinService = ReturnType<typeof createSpinService>;
