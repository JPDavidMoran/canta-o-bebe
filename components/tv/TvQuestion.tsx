import { tallyQuestion } from "@/lib/game/tally";
import type { Player, Round, Vote } from "@/lib/game/types";
import { Countdown } from "@/components/shared/Countdown";
import { QuestionText } from "@/components/shared/QuestionText";
import { VoteBars } from "@/components/shared/VoteBars";
import { VoteProgress } from "@/components/shared/VoteProgress";

const MAX_BARS_ON_TV = 8;

interface TvQuestionProps {
  round: Round;
  promptText: string;
  players: readonly Player[];
  votes: readonly Vote[];
}

export function TvQuestion({ round, promptText, players, votes }: TvQuestionProps) {
  const entries = tallyQuestion(votes, players).slice(0, MAX_BARS_ON_TV);
  return (
    <div className="flex w-full flex-col items-center gap-10">
      <QuestionText text={promptText} className="max-w-6xl text-6xl leading-tight" />
      <div className="w-full max-w-5xl">
        <VoteBars entries={entries} large />
      </div>
      <div className="flex gap-12 text-4xl opacity-80">
        <VoteProgress round={round} players={players} votes={votes} />
        <Countdown until={round.closes_at} large />
      </div>
    </div>
  );
}
