"use client";

import { useEffect, useState } from "react";
import { HostDashboard } from "./HostDashboard";
import { HostRoomPicker } from "./HostRoomPicker";

const HOST_ROOM_KEY = "cob:host-room";

/** Remembers which room the host is running, so a reload goes straight back to it. */
export function HostConsole({ onSignedOut }: { onSignedOut: () => void }) {
  const [code, setCode] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setCode(localStorage.getItem(HOST_ROOM_KEY));
    setReady(true);
  }, []);

  function selectRoom(next: string | null) {
    if (next) localStorage.setItem(HOST_ROOM_KEY, next);
    else localStorage.removeItem(HOST_ROOM_KEY);
    setCode(next);
  }

  if (!ready) return null;
  if (!code) return <HostRoomPicker onSelect={selectRoom} onSignedOut={onSignedOut} />;
  return <HostDashboard code={code} onChangeRoom={() => selectRoom(null)} onSignedOut={onSignedOut} />;
}
