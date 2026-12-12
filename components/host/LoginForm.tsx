"use client";

import { useState } from "react";
import { hostApi } from "@/lib/client/hostApi";
import { Button, Centered, ErrorText, Title } from "@/components/shared/ui";
import { useAction } from "@/components/shared/useAction";

export function LoginForm({ onSignedIn }: { onSignedIn: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const { run, pending, error } = useAction();

  async function submit() {
    if (await run(() => hostApi.login(username, password))) onSignedIn();
  }

  return (
    <Centered>
      <Title>🎛️ Panel del host</Title>
      <form className="flex w-full max-w-xs flex-col gap-3" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
        <input
          aria-label="Usuario"
          placeholder="Usuario"
          autoComplete="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          className="rounded-2xl bg-white/10 p-4 text-lg"
        />
        <input
          aria-label="Contraseña"
          placeholder="Contraseña"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="rounded-2xl bg-white/10 p-4 text-lg"
        />
        <ErrorText message={error} />
        <Button type="submit" disabled={pending || !username || !password}>{pending ? "Entrando…" : "Entrar"}</Button>
      </form>
    </Centered>
  );
}
