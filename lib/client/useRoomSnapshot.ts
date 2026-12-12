"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ROOM_CHANGED_EVENT, roomChannelName } from "@/lib/realtime/roomChannel";
import { browserSupabase } from "@/lib/supabase/client";
import { errorMessage } from "./api";
import { loadRoomSnapshot, type RoomSnapshot } from "./snapshot";

const REFETCH_DEBOUNCE_MS = 150;
/** Safety net in case a Realtime event is lost (phone asleep, flaky Wi-Fi). */
const SAFETY_REFRESH_MS = 10_000;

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
    // The server sends one throttled notice per change burst instead of one message per row.
    const channel = db.channel(roomChannelName(roomId)).on("broadcast", { event: ROOM_CHANGED_EVENT }, schedule);
    channel.subscribe((status) => status === "SUBSCRIBED" && schedule());
    return () => {
      clearTimeout(timer);
      void db.removeChannel(channel);
    };
  }, [roomId, onChange]);
}

/** Live room state: loads once, refetches on every room notice, on focus and every few seconds. */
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
