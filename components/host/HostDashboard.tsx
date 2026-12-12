"use client";

import { useRoomSnapshot } from "@/lib/client/useRoomSnapshot";
import { useRoundAdvancer } from "@/lib/client/useRoundAdvancer";
import { Button, Centered, ErrorText } from "@/components/shared/ui";
import { HostGameControls } from "./HostGameControls";
import { HostPlayers } from "./HostPlayers";
import { HostPrompts } from "./HostPrompts";
import { HostRoundPanel } from "./HostRoundPanel";
import { HostSettings } from "./HostSettings";
import { LogoutButton } from "./LogoutButton";

interface HostDashboardProps {
  code: string;
  onChangeRoom: () => void;
  onSignedOut: () => void;
}

export function HostDashboard({ code, onChangeRoom, onSignedOut }: HostDashboardProps) {
  const { snapshot, error } = useRoomSnapshot(code);
  // Backup for the TV: if it freezes, the host's phone still moves rounds along.
  useRoundAdvancer(snapshot?.round ?? null);

  if (error && !snapshot) {
    return (
      <Centered>
        <ErrorText message={error} />
        <Button tone="ghost" onClick={onChangeRoom}>Elegir otra sala</Button>
      </Centered>
    );
  }
  if (!snapshot) return <Centered><p className="animate-pulse text-2xl">Cargando sala…</p></Centered>;

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-4 pb-16">
      <header className="flex items-center justify-between">
        <div>
          <p className="font-display text-3xl tracking-widest text-gold">{snapshot.room.code}</p>
          <p className="text-sm opacity-60">
            <a className="underline" href={`/tv?room=${code}`} target="_blank" rel="noreferrer">Abrir tele</a>
            {" · "}
            <a className="underline" href={`/?room=${code}`} target="_blank" rel="noreferrer">Vista celular</a>
          </p>
        </div>
        <div className="flex gap-2">
          <Button tone="ghost" className="text-sm" onClick={onChangeRoom}>Cambiar sala</Button>
          <LogoutButton onSignedOut={onSignedOut} />
        </div>
      </header>
      <HostRoundPanel snapshot={snapshot} />
      <HostGameControls snapshot={snapshot} />
      <HostSettings room={snapshot.room} />
      <HostPlayers code={code} players={snapshot.players} />
      <HostPrompts code={code} prompts={snapshot.prompts} players={snapshot.players} />
    </main>
  );
}
