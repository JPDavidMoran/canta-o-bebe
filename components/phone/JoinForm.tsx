"use client";

import { useState } from "react";
import { guestApi } from "@/lib/client/guestApi";
import type { PlayerSession } from "@/lib/client/playerSession";
import { MAX_NAME_LENGTH } from "@/lib/game/constants";
import { Button, Centered, ErrorText, Title } from "@/components/shared/ui";
import { useAction } from "@/components/shared/useAction";

export function JoinForm({ code, onJoined }: { code: string; onJoined: (session: PlayerSession) => void }) {
  const [name, setName] = useState("");
  const { run, pending, error } = useAction();

  async function join() {
    await run(async () => {
      const { player, token } = await guestApi.join(code, name);
      onJoined({ playerId: player.id, token });
    });
  }

  return (
    <Centered>
      <Title>🎤🥃 Canta o Bebe</Title>
      <p className="text-sm uppercase tracking-widest opacity-60">Sala {code}</p>
      <form
        className="flex w-full max-w-xs flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void join();
        }}
      >
        <label htmlFor="player-name" className="text-2xl font-bold">¿Cómo te llamas?</label>
        <input
          id="player-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={MAX_NAME_LENGTH}
          autoComplete="nickname"
          className="rounded-2xl bg-white/10 p-4 text-center text-2xl"
        />
        <p className="text-xs opacity-50">Se pide una sola vez y no se puede cambiar.</p>
        <ErrorText message={error} />
        <Button type="submit" disabled={pending || name.trim().length === 0}>
          {pending ? "Entrando…" : "Entrar"}
        </Button>
      </form>
    </Centered>
  );
}
