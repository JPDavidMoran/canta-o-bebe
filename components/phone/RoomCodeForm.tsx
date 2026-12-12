"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ROOM_CODE_LENGTH } from "@/lib/game/constants";
import { Button, Centered, Title } from "@/components/shared/ui";

export function RoomCodeForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const ready = code.trim().length === ROOM_CODE_LENGTH;

  return (
    <Centered>
      <Title>🎤🥃 Canta o Bebe</Title>
      <form
        className="flex w-full max-w-xs flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (ready) router.push(`/?room=${code.trim().toUpperCase()}`);
        }}
      >
        <label className="text-xl" htmlFor="room-code">Código de la sala</label>
        <input
          id="room-code"
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          maxLength={ROOM_CODE_LENGTH}
          autoCapitalize="characters"
          autoComplete="off"
          className="rounded-2xl bg-white/10 p-4 text-center font-display text-4xl tracking-[0.4em] uppercase"
        />
        <Button type="submit" disabled={!ready}>Entrar</Button>
      </form>
    </Centered>
  );
}
