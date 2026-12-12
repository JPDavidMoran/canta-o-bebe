import { countVotesByPlayer, tallyChallenge } from "./tally";
import type { ChallengeOutcome, Round, RoundResult, Vote } from "./types";

/** A tie counts as a pass: the player only drinks when "no" clearly wins. */
export function resolveChallenge(votes: readonly Vote[]): ChallengeOutcome {
  const { passed, failed } = tallyChallenge(votes);
  return failed > passed ? "fail" : "pass";
}

/** Everyone tied for the most votes sings; with no votes at all, nobody does. */
export function resolveQuestion(votes: readonly Vote[]): string[] {
  const counts = countVotesByPlayer(votes);
  const max = Math.max(0, ...counts.values());
  if (max === 0) return [];
  return [...counts.entries()].filter(([, count]) => count === max).map(([playerId]) => playerId);
}

export function resolveRound(round: Pick<Round, "type">, votes: readonly Vote[]): RoundResult {
  if (round.type === "reto") return { outcome: resolveChallenge(votes) };
  return { winners: resolveQuestion(votes) };
}
