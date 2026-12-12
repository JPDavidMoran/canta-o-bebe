"use client";

import { useSearchParams } from "next/navigation";
import { useRoomSnapshot } from "@/lib/client/useRoomSnapshot";
import { useRoundAdvancer } from "@/lib/client/useRoundAdvancer";
import { normalizeRoomCode } from "@/lib/game/roomCode";
import { Centered, ErrorText, Title } from "@/components/shared/ui";
import { TvStage } from "./TvStage";

function TvRoom({ code }: { code: string }) {
  const { snapshot, error } = useRoomSnapshot(code);
  useRoundAdvancer(snapshot?.round ?? null);

  if (error && !snapshot) return <Centered><ErrorText message={error} /></Centered>;
  if (!snapshot) return <Centered><p className="animate-pulse text-5xl">Cargando… 🎤</p></Centered>;
  return <TvStage snapshot={snapshot} />;
}

export function TvApp() {
  const rawCode = useSearchParams().get("room");
  if (!rawCode) {
    return (
      <Centered>
        <Title className="text-6xl">📺 Canta o Bebe</Title>
        <p className="text-3xl opacity-70">Abre esta pantalla como /tv?room=CODIGO</p>
      </Centered>
    );
  }
  return <TvRoom code={normalizeRoomCode(rawCode)} />;
}
