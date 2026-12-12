"use client";

import { guestApi } from "@/lib/client/guestApi";
import { useLocalBallot } from "@/lib/client/useLocalBallot";
import { tallyQuestion } from "@/lib/game/tally";
import type { Player, Round, Vote } from "@/lib/game/types";
import { Countdown } from "@/components/shared/Countdown";
import { QuestionText } from "@/components/shared/QuestionText";
import { VoteBars } from "@/components/shared/VoteBars";
import { Button, Card, ErrorText } from "@/components/shared/ui";
import { useAction } from "@/components/shared/useAction";
import { VoteProgress } from "@/components/shared/VoteProgress";
import { usePlayerSessionContext } from "./PlayerSessionContext";

interface QuestionVoteProps {
  round: Round;
  promptText: string;
  players: readonly Player[];
  votes: readonly Vote[];
  me: Player;
}

export function QuestionVote({ round, promptText, players, votes, me }: QuestionVoteProps) {
  const { run, pending, error } = useAction();
  const session = usePlayerSessionContext();
  const { votedHere, markVoted } = useLocalBallot(round);
  const hasVoted = votedHere || votes.some((vote) => vote.voter_id === me.id);
  const candidates = players.filter((player) => player.active);
  const vote = (votedPlayerId: string) => run(async () => {
    await guestApi.vote(round.id, session, { votedPlayerId });
    markVoted();
  });

  return (
    <Card className="flex flex-col gap-4 text-center">
      <QuestionText text={promptText} className="text-2xl" />
      <div className="flex justify-between text-sm opacity-70">
        <VoteProgress round={round} players={players} votes={votes} />
        <Countdown until={round.closes_at} />
      </div>
      {hasVoted ? (
        <VoteBars entries={tallyQuestion(votes, players)} />
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {candidates.map((player) => (
            <Button key={player.id} tone="ghost" disabled={pending} onClick={() => void vote(player.id)} className="text-base">
              {player.name}{player.id === me.id ? " (yo)" : ""}
            </Button>
          ))}
        </div>
      )}
      <ErrorText message={error} />
    </Card>
  );
}
