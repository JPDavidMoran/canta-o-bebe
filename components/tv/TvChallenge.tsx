import { playerName } from "@/lib/game/phase";
import { tallyChallenge } from "@/lib/game/tally";
import type { Player, Round, Vote } from "@/lib/game/types";
import { ChallengeBar } from "@/components/shared/ChallengeBar";
import { Countdown } from "@/components/shared/Countdown";
import { VoteProgress } from "@/components/shared/VoteProgress";

interface TvChallengeProps {
  round: Round;
  promptText: string;
  players: readonly Player[];
  votes: readonly Vote[];
}

export function TvChallenge({ round, promptText, players, votes }: TvChallengeProps) {
  return (
    <div className="flex w-full flex-col items-center gap-10">
      <p className="text-4xl">😈 Reto para</p>
      <p className="font-display text-8xl text-gold">{playerName(players, round.target_player_id)}</p>
      <p className="max-w-6xl font-display text-6xl leading-tight">{promptText}</p>
      <div className="w-full max-w-4xl">
        <ChallengeBar tally={tallyChallenge(votes)} large />
      </div>
      <div className="flex gap-12 text-4xl opacity-80">
        <VoteProgress round={round} players={players} votes={votes} />
        <Countdown until={round.closes_at} large />
        <span>🎛️ El host termina la ronda</span>
      </div>
    </div>
  );
}
