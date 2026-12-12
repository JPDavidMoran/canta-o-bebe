"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { PlayerSession } from "@/lib/client/playerSession";

const PlayerSessionContext = createContext<PlayerSession | null>(null);

export function PlayerSessionProvider({ session, children }: { session: PlayerSession; children: ReactNode }) {
  return <PlayerSessionContext.Provider value={session}>{children}</PlayerSessionContext.Provider>;
}

/** The joined player's session; only valid inside PhoneGame, so a missing one is a bug. */
export function usePlayerSessionContext(): PlayerSession {
  const session = useContext(PlayerSessionContext);
  if (!session) throw new Error("usePlayerSessionContext se usó fuera de PlayerSessionProvider");
  return session;
}
