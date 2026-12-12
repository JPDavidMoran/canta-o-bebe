import { GameRuleError } from "@/lib/errors";
import { countVotesByPlayer, tallyChallenge } from "./tally";
import type { ChallengeOutcome, Round, RoundResult, Vote } from "./types";

/** The side with more votes, or null on a tie or with no votes. */
export function challengeMajority(votes: readonly Vote[]): ChallengeOutcome | null {
  const { passed, failed } = tallyChallenge(votes);
  if (passed === failed) return null;
  return passed > failed ? "pass" : "fail";
}

/** The majority decides; only when there is none does the host's decision count. */
export function resolveChallenge(votes: readonly Vote[], hostDecision: ChallengeOutcome | null): ChallengeOutcome {
  const outcome = challengeMajority(votes) ?? hostDecision;
  if (!outcome) throw new GameRuleError("Hay empate o nadie votó: elige si cumplió o no");
  return outcome;
}

/** Everyone tied for the most votes sings; with no votes at all, nobody does. */
export function resolveQuestion(votes: readonly Vote[]): string[] {
  const counts = countVotesByPlayer(votes);
  const max = Math.max(0, ...counts.values());
  if (max === 0) return [];
  return [...counts.entries()].filter(([, count]) => count === max).map(([playerId]) => playerId);
}

export function resolveRound(
  round: Pick<Round, "type">,
  votes: readonly Vote[],
  hostDecision: ChallengeOutcome | null = null,
): RoundResult {
  if (round.type === "reto") return { outcome: resolveChallenge(votes, hostDecision) };
  return { winners: resolveQuestion(votes) };
}
