"use client";

import { useCallback, useEffect, useState } from "react";
import { isPlayerSession, type PlayerSession } from "./playerSession";

/** v2: entries now carry the player token; older entries (bare ids) mean "join again". */
const STORAGE_KEY = "cob:players:v2";

type SessionMap = Record<string, unknown>;

function readMap(): SessionMap {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    return parsed && typeof parsed === "object" ? (parsed as SessionMap) : {};
  } catch {
    return {}; // Corrupt storage just means "not joined yet".
  }
}

function writeMap(map: SessionMap): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
}

/** The player's session for each room code, kept in localStorage so the name is asked only once. */
export function usePlayerSession(code: string | null) {
  const [session, setSession] = useState<PlayerSession | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = code ? readMap()[code] : undefined;
    setSession(isPlayerSession(stored) ? stored : null);
    setReady(true);
  }, [code]);

  const save = useCallback((next: PlayerSession) => {
    if (!code) return;
    writeMap({ ...readMap(), [code]: next });
    setSession(next);
  }, [code]);

  return { session, ready, save };
}
