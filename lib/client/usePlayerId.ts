"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "cob:players";

type PlayerMap = Record<string, string>;

function readMap(): PlayerMap {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    return parsed && typeof parsed === "object" ? (parsed as PlayerMap) : {};
  } catch {
    return {}; // Corrupt storage just means "not joined yet".
  }
}

function writeMap(map: PlayerMap): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
}

/** The player's id for each room code, kept in localStorage so the name is asked only once. */
export function usePlayerId(code: string | null) {
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setPlayerId(code ? (readMap()[code] ?? null) : null);
    setReady(true);
  }, [code]);

  const save = useCallback((id: string) => {
    if (!code) return;
    writeMap({ ...readMap(), [code]: id });
    setPlayerId(id);
  }, [code]);

  return { playerId, ready, save };
}
