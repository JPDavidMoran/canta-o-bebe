"use client";

import { hostApi } from "@/lib/client/hostApi";
import type { Player } from "@/lib/game/types";
import { Card, ErrorText } from "@/components/shared/ui";
import { useAction } from "@/components/shared/useAction";

export function HostPlayers({ code, players }: { code: string; players: readonly Player[] }) {
  const { run, pending, error } = useAction();
  const active = players.filter((player) => player.active);

  function kick(player: Player) {
    if (window.confirm(`¿Expulsar a ${player.name}?`)) void run(() => hostApi.kick(code, player.id));
  }

  return (
    <Card className="flex flex-col gap-2">
      <h2 className="font-bold">👥 Jugadores ({active.length})</h2>
      <ul className="divide-y divide-white/10">
        {active.map((player) => (
          <li key={player.id} className="flex items-center justify-between py-2">
            <span>
              {player.name} <span className="text-xs opacity-60">🎤{player.songs} 🥃{player.shots} 😇{player.challenges_done}{player.picked_in_cycle ? " · ya salió" : ""}</span>
            </span>
            <button className="text-sm text-red-300 underline" disabled={pending} onClick={() => kick(player)}>Expulsar</button>
          </li>
        ))}
      </ul>
      <ErrorText message={error} />
    </Card>
  );
}
