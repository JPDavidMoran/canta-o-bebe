"use client";

import { useSearchParams } from "next/navigation";
import { usePlayerId } from "@/lib/client/usePlayerId";
import { useRoomSnapshot } from "@/lib/client/useRoomSnapshot";
import { normalizeRoomCode } from "@/lib/game/roomCode";
import { Centered, ErrorText, Title } from "@/components/shared/ui";
import { JoinForm } from "./JoinForm";
import { PhoneGame } from "./PhoneGame";
import { RoomCodeForm } from "./RoomCodeForm";

function PhoneRoom({ code }: { code: string }) {
  const { snapshot, error, refresh } = useRoomSnapshot(code);
  const { playerId, ready, save } = usePlayerId(code);

  if (error && !snapshot) {
    return (
      <Centered>
        <ErrorText message={error} />
        <a href="/" className="underline">Cambiar de sala</a>
      </Centered>
    );
  }
  if (!snapshot || !ready) return <Centered><p className="animate-pulse text-2xl">Cargando… 🎤</p></Centered>;

  const me = snapshot.players.find((player) => player.id === playerId);
  if (!me) return <JoinForm code={code} onJoined={(id) => { save(id); void refresh(); }} />;
  if (!me.active) {
    return (
      <Centered>
        <Title>🚪 Te sacaron de la sala</Title>
        <p className="opacity-70">Si es un error, habla con quien organiza.</p>
      </Centered>
    );
  }
  return <PhoneGame snapshot={snapshot} me={me} />;
}

export function PhoneApp() {
  const rawCode = useSearchParams().get("room");
  const code = rawCode ? normalizeRoomCode(rawCode) : null;
  return code ? <PhoneRoom code={code} /> : <RoomCodeForm />;
}
