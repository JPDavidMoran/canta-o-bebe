"use client";

import { hostApi } from "@/lib/client/hostApi";
import { currentPrompt, type RoomSnapshot } from "@/lib/client/snapshot";
import { playerName } from "@/lib/game/phase";
import { isChallengeResult, isOpenRound } from "@/lib/game/types";
import { isVotingOpen } from "@/lib/game/voting";
import { Countdown } from "@/components/shared/Countdown";
import { resultCopy } from "@/components/shared/ResultMessage";
import { Button, Card, ErrorText } from "@/components/shared/ui";
import { useAction } from "@/components/shared/useAction";
import { VoteProgress } from "@/components/shared/VoteProgress";
import { HostCloseButtons } from "./HostCloseButtons";
import { HostPendingVoters } from "./HostPendingVoters";

const STATUS_LABEL = { spinning: "🎡 Girando", revealed: "😈 Reto en juego", voting: "❓ Votando", result: "🏁 Resultado", skipped: "⏭️ Saltada" };

export function HostRoundPanel({ snapshot }: { snapshot: RoomSnapshot }) {
  const { round, players, votes } = snapshot;
  const { run, pending, error } = useAction();
  if (!round) return <Card><p className="opacity-70">Todavía no hay rondas. ¡Gira la ruleta!</p></Card>;

  const prompt = currentPrompt(snapshot);
  const open = isVotingOpen(round);
  const isFinishedChallenge = round.status === "result" && round.result !== null && isChallengeResult(round.result);

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="font-bold">{STATUS_LABEL[round.status]}</h2>
        {open && <Countdown until={round.closes_at} />}
      </div>
      {round.type === "reto" && <p>Para <b className="text-gold">{playerName(players, round.target_player_id)}</b></p>}
      <p className="text-lg">{round.type === "pregunta" ? "¿Quién es más probable que… " : ""}{prompt?.text ?? "(idea borrada)"}</p>
      {open && <VoteProgress round={round} players={players} votes={votes} className="text-sm opacity-70" />}
      {open && <HostPendingVoters round={round} players={players} votes={votes} />}
      {round.status === "result" && <p className="font-bold">{resultCopy(round, players).emoji} {resultCopy(round, players).headline}</p>}
      <div className="grid grid-cols-2 gap-2">
        {open && <HostCloseButtons round={round} votes={votes} pending={pending} onClose={(outcome) => run(() => hostApi.close(round.id, outcome))} />}
        {open && <Button tone="ghost" disabled={pending} onClick={() => run(() => hostApi.changePrompt(round.id))}>🔄 Cambiar idea</Button>}
        {isOpenRound(round) && <Button tone="ghost" disabled={pending} onClick={() => run(() => hostApi.skip(round.id))}>⏭️ Saltar ronda</Button>}
        {isFinishedChallenge && (
          <>
            <Button tone="mint" disabled={pending} onClick={() => run(() => hostApi.override(round.id, "pass"))}>Marcar: cumplió</Button>
            <Button tone="danger" disabled={pending} onClick={() => run(() => hostApi.override(round.id, "fail"))}>Marcar: no cumplió</Button>
          </>
        )}
      </div>
      <ErrorText message={error} />
    </Card>
  );
}
