import { GameRuleError } from "@/lib/errors";
import { isDue } from "./timing";
import type { Player, Round, Vote } from "./types";

export type VoteChoice = { passed: boolean } | { votedPlayerId: string };
export type RoundTransition = "reveal" | "close" | null;

/** In a challenge everyone but the chosen player votes; in a question everyone does. */
export function eligibleVoterIds(round: Pick<Round, "type" | "target_player_id">, players: readonly Player[]): string[] {
  return players
    .filter((player) => player.active)
    .filter((player) => round.type === "pregunta" || player.id !== round.target_player_id)
    .map((player) => player.id);
}

export function allVoted(round: Round, players: readonly Player[], votes: readonly Vote[]): boolean {
  const eligible = eligibleVoterIds(round, players);
  const voters = new Set(votes.map((vote) => vote.voter_id));
  return eligible.length > 0 && eligible.every((id) => voters.has(id));
}

export function isVotingOpen(round: Pick<Round, "status">): boolean {
  return round.status === "revealed" || round.status === "voting";
}

/** Questions close on time or when everyone voted; challenges only close when the host ends them. */
export function nextTransition(round: Round, players: readonly Player[], votes: readonly Vote[], now: Date): RoundTransition {
  if (round.status === "spinning") return isDue(round.reveal_at, now) ? "reveal" : null;
  if (!isVotingOpen(round) || round.type === "reto") return null;
  return isDue(round.closes_at, now) || allVoted(round, players, votes) ? "close" : null;
}

function assertChoiceMatchesRound(round: Round, choice: VoteChoice, players: readonly Player[]): void {
  if (round.type === "reto") {
    if (!("passed" in choice)) throw new GameRuleError("En un reto se vota cumplió o no cumplió");
    return;
  }
  if (!("votedPlayerId" in choice)) throw new GameRuleError("En una pregunta se vota por un jugador");
  const candidate = players.find((player) => player.id === choice.votedPlayerId && player.active);
  if (!candidate) throw new GameRuleError("Ese jugador no está en la sala");
}

export function assertCanVote(round: Round, voter: Player, choice: VoteChoice, players: readonly Player[]): void {
  if (!isVotingOpen(round)) throw new GameRuleError("La votación no está abierta");
  if (!voter.active || voter.room_id !== round.room_id) throw new GameRuleError("No puedes votar en esta sala");
  if (round.type === "reto" && voter.id === round.target_player_id) {
    throw new GameRuleError("No puedes votar en tu propio reto");
  }
  assertChoiceMatchesRound(round, choice, players);
}
