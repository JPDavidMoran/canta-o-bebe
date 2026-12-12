import { eligibleVoterIds, isVotingOpen } from "./voting";
import type { Player, Round, Vote } from "./types";

/** When a screen should ask the server to move the round on; null when only the host can. */
export function roundDeadline(round: Pick<Round, "status" | "reveal_at" | "closes_at">): string | null {
  if (round.status === "spinning") return round.reveal_at;
  return isVotingOpen(round) ? round.closes_at : null;
}

/** Eligible players still missing a vote: usually someone who left without being kicked. */
export function pendingVoterIds(round: Pick<Round, "type" | "target_player_id">, players: readonly Player[], votes: readonly Vote[]): string[] {
  const voted = new Set(votes.map((vote) => vote.voter_id));
  return eligibleVoterIds(round, players).filter((id) => !voted.has(id));
}

/** Identifies one ballot: swapping the idea keeps the round id but clears its votes. */
export function ballotKey(round: Pick<Round, "id" | "prompt_id" | "reveal_at">): string {
  return `${round.id}:${round.prompt_id ?? ""}:${round.reveal_at ?? ""}`;
}
