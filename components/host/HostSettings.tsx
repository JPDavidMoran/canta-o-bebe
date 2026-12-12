"use client";

import { useEffect, useState } from "react";
import { hostApi } from "@/lib/client/hostApi";
import { MAX_VOTE_SECONDS, MIN_VOTE_SECONDS } from "@/lib/game/constants";
import type { Room, RouletteMode } from "@/lib/game/types";
import { Button, Card, ErrorText } from "@/components/shared/ui";
import { useAction } from "@/components/shared/useAction";

const MODE_LABELS: Record<RouletteMode, string> = {
  sin_repetir: "Sin repetir (cada uno sale una vez por ciclo)",
  con_repetir: "Con repetir (cualquiera en cualquier giro)",
};

export function HostSettings({ room }: { room: Room }) {
  const [seconds, setSeconds] = useState(room.vote_seconds);
  const { run, pending, error } = useAction();
  useEffect(() => setSeconds(room.vote_seconds), [room.vote_seconds]);

  return (
    <Card className="flex flex-col gap-3">
      <h2 className="font-bold">⚙️ Ajustes · ciclo {room.cycle}</h2>
      <select
        aria-label="Modo de ruleta"
        value={room.roulette_mode}
        disabled={pending}
        onChange={(event) => run(() => hostApi.settings(room.code, { roulette_mode: event.target.value as RouletteMode }))}
        className="rounded-xl bg-white/10 p-3"
      >
        {Object.entries(MODE_LABELS).map(([mode, label]) => <option key={mode} value={mode} className="bg-stage">{label}</option>)}
      </select>
      <div className="flex items-center gap-2">
        <label htmlFor="vote-seconds" className="flex-1">Segundos para votar</label>
        <input
          id="vote-seconds"
          type="number"
          min={MIN_VOTE_SECONDS}
          max={MAX_VOTE_SECONDS}
          value={seconds}
          onChange={(event) => setSeconds(Number(event.target.value))}
          className="w-20 rounded-xl bg-white/10 p-2 text-center"
        />
        <Button tone="ghost" className="py-2 text-sm" disabled={pending || seconds === room.vote_seconds}
          onClick={() => run(() => hostApi.settings(room.code, { vote_seconds: seconds }))}>
          Guardar
        </Button>
      </div>
      <ErrorText message={error} />
    </Card>
  );
}
