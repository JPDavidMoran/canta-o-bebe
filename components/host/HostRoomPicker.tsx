"use client";

import { useState } from "react";
import { hostApi } from "@/lib/client/hostApi";
import { ROOM_CODE_LENGTH } from "@/lib/game/constants";
import { Button, Card, Centered, ErrorText, Title } from "@/components/shared/ui";
import { useAction } from "@/components/shared/useAction";
import { LogoutButton } from "./LogoutButton";

export function HostRoomPicker({ onSelect, onSignedOut }: { onSelect: (code: string) => void; onSignedOut: () => void }) {
  const [code, setCode] = useState("");
  const { run, pending, error } = useAction();

  async function create() {
    await run(async () => {
      const { room } = await hostApi.createRoom();
      onSelect(room.code);
    });
  }

  return (
    <Centered>
      <Title>🎛️ Panel del host</Title>
      <Card className="flex w-full max-w-sm flex-col gap-4">
        <Button disabled={pending} onClick={() => void create()}>{pending ? "Creando…" : "✨ Crear sala nueva"}</Button>
        <form
          className="flex gap-2"
          onSubmit={(event) => { event.preventDefault(); if (code.length === ROOM_CODE_LENGTH) onSelect(code); }}
        >
          <input
            aria-label="Código de una sala existente"
            placeholder="KRAO"
            value={code}
            maxLength={ROOM_CODE_LENGTH}
            onChange={(event) => setCode(event.target.value.toUpperCase())}
            className="w-full rounded-2xl bg-white/10 p-3 text-center font-display text-2xl tracking-widest"
          />
          <Button type="submit" tone="ghost" disabled={code.length !== ROOM_CODE_LENGTH}>Abrir</Button>
        </form>
        <ErrorText message={error} />
      </Card>
      <LogoutButton onSignedOut={onSignedOut} />
    </Centered>
  );
}
