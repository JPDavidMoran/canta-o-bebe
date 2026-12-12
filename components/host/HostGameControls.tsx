"use client";

import { hostApi } from "@/lib/client/hostApi";
import type { RoomSnapshot } from "@/lib/client/snapshot";
import { isOpenRound, type SpinKind } from "@/lib/game/types";
import { Button, Card, ErrorText } from "@/components/shared/ui";
import { useAction } from "@/components/shared/useAction";

export function HostGameControls({ snapshot }: { snapshot: RoomSnapshot }) {
  const { room, round } = snapshot;
  const { run, pending, error } = useAction();
  const finished = room.status === "finished";
  const roundOpen = round !== null && isOpenRound(round);
  const spinDisabled = pending || roundOpen || finished;
  const spin = (kind: SpinKind) => run(() => hostApi.spin(room.code, kind));

  function confirmThen(message: string, action: () => Promise<unknown>) {
    if (window.confirm(message)) void run(action);
  }

  return (
    <Card className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-2">
        <Button disabled={spinDisabled} onClick={() => spin("reto")}>🎡 Girar ruleta – Reto</Button>
        <Button tone="gold" disabled={spinDisabled} onClick={() => spin("pregunta")}>❓ Lanzar pregunta</Button>
        <Button tone="ghost" disabled={spinDisabled} onClick={() => spin("aleatorio")}>🎲 Aleatorio</Button>
      </div>
      {roundOpen && <p className="text-center text-sm opacity-60">Hay una ronda en curso: ciérrala o sáltala para girar otra vez.</p>}
      <div className="grid grid-cols-2 gap-2">
        <Button tone="ghost" className="text-sm" disabled={pending || finished}
          onClick={() => confirmThen("¿Terminar el juego y mostrar el ranking final?", () => hostApi.finish(room.code))}>
          🏁 Terminar juego
        </Button>
        <Button tone="danger" className="text-sm" disabled={pending}
          onClick={() => confirmThen("¿Reiniciar? Se borran rondas y contadores; se mantienen jugadores e ideas.", () => hostApi.reset(room.code))}>
          ♻️ Reiniciar juego
        </Button>
      </div>
      <ErrorText message={error} />
    </Card>
  );
}
