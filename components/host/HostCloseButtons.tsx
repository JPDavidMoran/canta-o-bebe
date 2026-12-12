"use client";

import { challengeMajority } from "@/lib/game/resolveRound";
import type { ChallengeOutcome, Round, Vote } from "@/lib/game/types";
import { Button } from "@/components/shared/ui";

const OUTCOME_LABEL: Record<ChallengeOutcome, string> = { pass: "✅ Cumplió", fail: "❌ No cumplió" };

interface HostCloseButtonsProps {
  round: Round;
  votes: readonly Vote[];
  pending: boolean;
  onClose: (outcome?: ChallengeOutcome) => void;
}

/**
 * Questions close with one button. A challenge never closes on its own: the majority
 * decides, and on a tie or with no votes the host picks the outcome.
 */
export function HostCloseButtons({ round, votes, pending, onClose }: HostCloseButtonsProps) {
  if (round.type === "pregunta") {
    return <Button tone="gold" disabled={pending} onClick={() => onClose()}>Cerrar votación</Button>;
  }
  const majority = challengeMajority(votes);
  if (majority) {
    return (
      <Button tone="gold" className="col-span-2" disabled={pending} onClick={() => onClose()}>
        🏁 Terminar ronda · gana {OUTCOME_LABEL[majority]} por mayoría
      </Button>
    );
  }
  return (
    <>
      <p className="col-span-2 text-sm opacity-70">
        {votes.length === 0 ? "Nadie votó todavía" : "Hay empate"}: si terminas ahora, decides tú.
      </p>
      <Button tone="mint" disabled={pending} onClick={() => onClose("pass")}>🏁 Terminar: {OUTCOME_LABEL.pass}</Button>
      <Button tone="danger" disabled={pending} onClick={() => onClose("fail")}>🏁 Terminar: {OUTCOME_LABEL.fail}</Button>
    </>
  );
}
