"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { browserSupabase } from "@/lib/supabase/client";
import { errorMessage } from "./api";
import { loadRoomSnapshot, type RoomSnapshot } from "./snapshot";

const REFETCH_DEBOUNCE_MS = 150;
/** Safety net in case a Realtime event is lost (phone asleep, flaky Wi-Fi). */
const SAFETY_REFRESH_MS = 10_000;
const ROOM_TABLES = ["players", "prompts", "rounds", "votes"] as const;

function useSnapshotLoader(code: string | null) {
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const refresh = useCallback(async () => {
    if (!code) return;
    const requestId = ++latestRequest.current;
    try {
      const next = await loadRoomSnapshot(code);
      if (requestId === latestRequest.current) {
        setSnapshot(next);
        setError(null);
      }
    } catch (cause) {
      if (requestId === latestRequest.current) setError(errorMessage(cause));
    }
  }, [code]);

  return { snapshot, error, refresh };
}

function useRealtime(roomId: string | undefined, onChange: () => void) {
  useEffect(() => {
    if (!roomId) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(onChange, REFETCH_DEBOUNCE_MS);
    };
    const db = browserSupabase();
    let channel = db
      .channel(`room:${roomId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "rooms", filter: `id=eq.${roomId}` }, schedule);
    for (const table of ROOM_TABLES) {
      channel = channel.on("postgres_changes", { event: "*", schema: "public", table, filter: `room_id=eq.${roomId}` }, schedule);
    }
    channel.subscribe((status) => status === "SUBSCRIBED" && schedule());
    return () => {
      clearTimeout(timer);
      void db.removeChannel(channel);
    };
  }, [roomId, onChange]);
}

/** Live room state: loads once, refetches on any Realtime change, on focus and every few seconds. */
export function useRoomSnapshot(code: string | null) {
  const { snapshot, error, refresh } = useSnapshotLoader(code);

  useEffect(() => {
    void refresh();
    const interval = setInterval(() => void refresh(), SAFETY_REFRESH_MS);
    const onVisible = () => document.visibilityState === "visible" && void refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  useRealtime(snapshot?.room.id, refresh);
  return { snapshot, error, refresh };
}
