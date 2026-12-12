import { GameRuleError } from "@/lib/errors";
import { resolveRound } from "@/lib/game/resolveRound";
import { invertDeltas, statDeltas } from "@/lib/game/stats";
import { isVotingOpen, nextTransition, type RoundTransition } from "@/lib/game/voting";
import { isChallengeResult, type ChallengeOutcome, type RoundStatus } from "@/lib/game/types";
import { logger } from "@/lib/logger";
import type { ServiceDeps } from "./deps";

const VOTING_STATUSES: readonly RoundStatus[] = ["revealed", "voting"];

export function createRoundLifecycleService({ repos, now, notifier }: ServiceDeps) {
  /**
   * The conditional status update is the gate: if the TV, the host and the last vote all
   * try to close at once, only one wins and applies the counters.
   */
  async function closeIfOpen(roundId: string, hostDecision: ChallengeOutcome | null = null): Promise<boolean> {
    const round = await repos.rounds.getById(roundId);
    const result = resolveRound(round, await repos.votes.listByRound(roundId), hostDecision);
    const won = await repos.rounds.transition(roundId, VOTING_STATUSES, { status: "result", result });
    if (!won) return false;
    await repos.players.applyDeltas(statDeltas(round, result));
    notifier.roomChanged(round.room_id);
    logger.info("round closed", { roomId: round.room_id, roundId, result });
    return true;
  }

  return {
    closeIfOpen,

    /** Idempotent, time-checked transition; safe to call early or repeatedly. */
    async advance(roundId: string): Promise<RoundTransition> {
      const round = await repos.rounds.getById(roundId);
      const [players, votes] = await Promise.all([
        repos.players.listByRoom(round.room_id),
        repos.votes.listByRound(roundId),
      ]);
      const transition = nextTransition(round, players, votes, now());
      if (transition === "reveal" && (await repos.rounds.transition(roundId, ["spinning"], { status: "revealed" }))) {
        notifier.roomChanged(round.room_id);
      }
      if (transition === "close") await closeIfOpen(roundId);
      return transition;
    },

    /** Host ends the round; for a challenge `decision` settles a tie or a round nobody voted on. */
    async close(roundId: string, decision: ChallengeOutcome | null = null): Promise<void> {
      const round = await repos.rounds.getById(roundId);
      if (!isVotingOpen(round)) throw new GameRuleError("No hay una votación abierta en esta ronda");
      await closeIfOpen(roundId, decision);
    },

    async override(roundId: string, outcome: ChallengeOutcome): Promise<void> {
      const round = await repos.rounds.getById(roundId);
      if (round.status !== "result" || !round.result || !isChallengeResult(round.result)) {
        throw new GameRuleError("Solo se puede corregir el resultado de un reto terminado");
      }
      if (round.result.outcome === outcome) return;
      const corrections = [...invertDeltas(statDeltas(round, round.result)), ...statDeltas(round, { outcome })];
      await repos.rounds.update(roundId, { result: { outcome } });
      await repos.players.applyDeltas(corrections);
      notifier.roomChanged(round.room_id);
      logger.info("round overridden", { roomId: round.room_id, roundId, outcome });
    },
  };
}

export type RoundLifecycleService = ReturnType<typeof createRoundLifecycleService>;
