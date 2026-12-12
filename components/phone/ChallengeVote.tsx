"use client";

import { guestApi } from "@/lib/client/guestApi";
import { useLocalBallot } from "@/lib/client/useLocalBallot";
import { playerName } from "@/lib/game/phase";
import { tallyChallenge } from "@/lib/game/tally";
import type { Player, Round, Vote } from "@/lib/game/types";
import { ChallengeBar } from "@/components/shared/ChallengeBar";
import { Countdown } from "@/components/shared/Countdown";
import { Button, Card, ErrorText } from "@/components/shared/ui";
import { useAction } from "@/components/shared/useAction";
import { VoteProgress } from "@/components/shared/VoteProgress";
import { usePlayerSessionContext } from "./PlayerSessionContext";

interface ChallengeVoteProps {
  round: Round;
  promptText: string;
  players: readonly Player[];
  votes: readonly Vote[];
  me: Player;
}

export function ChallengeVote({ round, promptText, players, votes, me }: ChallengeVoteProps) {
  const { run, pending, error } = useAction();
  const isTarget = round.target_player_id === me.id;
  const session = usePlayerSessionContext();
  const { votedHere, markVoted } = useLocalBallot(round);
  const hasVoted = votedHere || votes.some((vote) => vote.voter_id === me.id);
  const vote = (passed: boolean) => run(async () => {
    await guestApi.vote(round.id, session, { passed });
    markVoted();
  });

  return (
    <Card className="flex flex-col gap-4 text-center">
      {isTarget ? (
        <p className="font-display text-4xl text-gold">¡Te tocó! 😈</p>
      ) : (
        <p className="text-lg">Reto para <b className="text-gold">{playerName(players, round.target_player_id)}</b></p>
      )}
      <p className="font-display text-2xl">{promptText}</p>
      <div className="flex justify-between text-sm opacity-70">
        <VoteProgress round={round} players={players} votes={votes} />
        <Countdown until={round.closes_at} />
      </div>
      {!isTarget && !hasVoted ? (
        <div className="grid grid-cols-2 gap-3">
          <Button tone="mint" disabled={pending} onClick={() => void vote(true)}>✅ Cumplió</Button>
          <Button tone="danger" disabled={pending} onClick={() => void vote(false)}>❌ No cumplió</Button>
        </div>
      ) : (
        <ChallengeBar tally={tallyChallenge(votes)} />
      )}
      <p className="text-sm opacity-60">🎛️ El host termina la ronda: gana la mayoría y, si hay empate, decide el host.</p>
      <ErrorText message={error} />
    </Card>
  );
}
