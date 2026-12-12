"use client";

import { useEffect, useState } from "react";
import { hostApi } from "@/lib/client/hostApi";
import { Centered } from "@/components/shared/ui";
import { HostConsole } from "./HostConsole";
import { LoginForm } from "./LoginForm";

type AuthState = "checking" | "signed-out" | "signed-in";

export function HostApp() {
  const [auth, setAuth] = useState<AuthState>("checking");

  useEffect(() => {
    hostApi
      .session()
      .then(({ authenticated }) => setAuth(authenticated ? "signed-in" : "signed-out"))
      .catch(() => setAuth("signed-out"));
  }, []);

  if (auth === "checking") return <Centered><p className="animate-pulse text-2xl">Cargando…</p></Centered>;
  if (auth === "signed-out") return <LoginForm onSignedIn={() => setAuth("signed-in")} />;
  return <HostConsole onSignedOut={() => setAuth("signed-out")} />;
}
