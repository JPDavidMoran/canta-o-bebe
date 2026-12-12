import { isChallengeResult, type Round, type RoundResult, type StatDelta } from "./types";

function delta(playerId: string, songs: number, shots: number, challengesDone: number): StatDelta {
  return { playerId, songs, shots, challenges_done: challengesDone };
}

export function statDeltas(round: Pick<Round, "target_player_id">, result: RoundResult): StatDelta[] {
  if (!isChallengeResult(result)) return result.winners.map((id) => delta(id, 1, 0, 0));
  if (!round.target_player_id) return [];
  if (result.outcome === "fail") return [delta(round.target_player_id, 1, 1, 0)];
  return [delta(round.target_player_id, 0, 0, 1)];
}

export function invertDeltas(deltas: readonly StatDelta[]): StatDelta[] {
  return deltas.map((d) => delta(d.playerId, -d.songs, -d.shots, -d.challenges_done));
}
