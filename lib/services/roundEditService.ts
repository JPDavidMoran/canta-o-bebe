import { GameRuleError } from "@/lib/errors";
import { pickPrompt } from "@/lib/game/pickPrompt";
import { restartedVotingTiming } from "@/lib/game/timing";
import { isVotingOpen } from "@/lib/game/voting";
import type { RoundStatus } from "@/lib/game/types";
import { logger } from "@/lib/logger";
import { commitPromptPick } from "./commitPicks";
import type { ServiceDeps } from "./deps";

const OPEN_STATUSES: readonly RoundStatus[] = ["spinning", "revealed", "voting"];

/** Host corrections to a round in progress: swap its idea or skip it. */
export function createRoundEditService({ repos, rng, now, notifier }: ServiceDeps) {
  return {
    /** Same player, new random idea; votes and the timer start over. */
    async changePrompt(roundId: string): Promise<void> {
      const round = await repos.rounds.getById(roundId);
      if (!isVotingOpen(round)) throw new GameRuleError("Solo se puede cambiar la idea cuando ya se ve en pantalla");
      const room = await repos.rooms.getById(round.room_id);
      const discarded = round.prompt_id ? [round.prompt_id] : [];
      const pick = pickPrompt(await repos.prompts.listByRoom(room.id), round.type, rng, discarded);
      await repos.votes.removeByRound(roundId);
      await repos.rounds.update(roundId, { prompt_id: pick.chosen.id, ...restartedVotingTiming(round.type, now(), room.vote_seconds) });
      await commitPromptPick(repos, room.id, round.type, pick);
      if (round.prompt_id) await repos.prompts.markUsed(round.prompt_id);
      await repos.rooms.touch(room.id);
      notifier.roomChanged(room.id);
      logger.info("prompt changed", { roomId: room.id, roundId, promptId: pick.chosen.id });
    },

    /** Cancels the round; the chosen player gets their turn back in sin_repetir. */
    async skip(roundId: string): Promise<void> {
      const round = await repos.rounds.getById(roundId);
      const skipped = await repos.rounds.transition(roundId, OPEN_STATUSES, { status: "skipped" });
      if (!skipped) throw new GameRuleError("La ronda ya terminó");
      const room = await repos.rooms.getById(round.room_id);
      if (round.target_player_id && room.roulette_mode === "sin_repetir") {
        await repos.players.update(round.target_player_id, { picked_in_cycle: false });
      }
      notifier.roomChanged(room.id);
      logger.info("round skipped", { roomId: room.id, roundId });
    },
  };
}

export type RoundEditService = ReturnType<typeof createRoundEditService>;
