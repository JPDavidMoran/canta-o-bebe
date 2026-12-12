"use client";

import { useSearchParams } from "next/navigation";
import { usePlayerSession } from "@/lib/client/usePlayerSession";
import { useRoomSnapshot } from "@/lib/client/useRoomSnapshot";
import { normalizeRoomCode } from "@/lib/game/roomCode";
import { Centered, ErrorText, Title } from "@/components/shared/ui";
import { JoinForm } from "./JoinForm";
import { PhoneGame } from "./PhoneGame";
import { PlayerSessionProvider } from "./PlayerSessionContext";
import { RoomCodeForm } from "./RoomCodeForm";

function PhoneRoom({ code }: { code: string }) {
  const { snapshot, error, refresh } = useRoomSnapshot(code);
  const { session, ready, save } = usePlayerSession(code);

  if (error && !snapshot) {
    return (
      <Centered>
        <ErrorText message={error} />
        <a href="/" className="underline">Cambiar de sala</a>
      </Centered>
    );
  }
  if (!snapshot || !ready) return <Centered><p className="animate-pulse text-2xl">Cargando… 🎤</p></Centered>;

  const me = session ? snapshot.players.find((player) => player.id === session.playerId) : undefined;
  if (!session || !me) return <JoinForm code={code} onJoined={(joined) => { save(joined); void refresh(); }} />;
  if (!me.active) {
    return (
      <Centered>
        <Title>🚪 Te sacaron de la sala</Title>
        <p className="opacity-70">Si es un error, habla con quien organiza.</p>
      </Centered>
    );
  }
  return (
    <PlayerSessionProvider session={session}>
      <PhoneGame snapshot={snapshot} me={me} />
    </PlayerSessionProvider>
  );
}

export function PhoneApp() {
  const rawCode = useSearchParams().get("room");
  const code = rawCode ? normalizeRoomCode(rawCode) : null;
  return code ? <PhoneRoom code={code} /> : <RoomCodeForm />;
}
