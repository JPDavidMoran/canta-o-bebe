import { eligibleVoterIds } from "@/lib/game/voting";
import type { Player, Round, Vote } from "@/lib/game/types";

export function VoteProgress({ round, players, votes, className = "" }: {
  round: Round;
  players: readonly Player[];
  votes: readonly Vote[];
  className?: string;
}) {
  const eligible = eligibleVoterIds(round, players).length;
  return <span className={className}>Votaron {votes.length}/{eligible}</span>;
}
