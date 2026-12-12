import type { Player, Vote } from "./types";

export interface ChallengeTally {
  passed: number;
  failed: number;
}

export interface QuestionTallyEntry {
  player: Player;
  votes: number;
}

export function tallyChallenge(votes: readonly Vote[]): ChallengeTally {
  const passed = votes.filter((vote) => vote.passed === true).length;
  const failed = votes.filter((vote) => vote.passed === false).length;
  return { passed, failed };
}

export function countVotesByPlayer(votes: readonly Vote[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const vote of votes) {
    if (!vote.voted_player_id) continue;
    counts.set(vote.voted_player_id, (counts.get(vote.voted_player_id) ?? 0) + 1);
  }
  return counts;
}

/** Players sorted by votes received, most voted first; players with no votes are included. */
export function tallyQuestion(votes: readonly Vote[], players: readonly Player[]): QuestionTallyEntry[] {
  const counts = countVotesByPlayer(votes);
  return players
    .filter((player) => player.active || counts.has(player.id))
    .map((player) => ({ player, votes: counts.get(player.id) ?? 0 }))
    .sort((a, b) => b.votes - a.votes || a.player.name.localeCompare(b.player.name));
}
