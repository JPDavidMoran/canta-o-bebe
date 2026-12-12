import { NotFoundError } from "@/lib/errors";
import { allVoted, assertCanVote, type VoteChoice } from "@/lib/game/voting";
import type { ServiceDeps } from "./deps";
import type { RoundLifecycleService } from "./roundLifecycleService";

export function createVoteService({ repos }: ServiceDeps, lifecycle: Pick<RoundLifecycleService, "closeIfOpen">) {
  return {
    /** Records one vote; the last expected vote closes the round right away. */
    async vote(roundId: string, voterId: string, choice: VoteChoice): Promise<void> {
      const round = await repos.rounds.getById(roundId);
      const players = await repos.players.listByRoom(round.room_id);
      const voter = players.find((player) => player.id === voterId);
      if (!voter) throw new NotFoundError("No encontramos tu jugador en esta sala");
      assertCanVote(round, voter, choice, players);
      await repos.votes.create({
        round_id: round.id,
        room_id: round.room_id,
        voter_id: voter.id,
        passed: "passed" in choice ? choice.passed : null,
        voted_player_id: "votedPlayerId" in choice ? choice.votedPlayerId : null,
      });
      if (allVoted(round, players, await repos.votes.listByRound(roundId))) await lifecycle.closeIfOpen(roundId);
    },
  };
}

export type VoteService = ReturnType<typeof createVoteService>;
