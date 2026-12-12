"use client";

import { useEffect, useState } from "react";

const TICK_MS = 250;
const MS_PER_SECOND = 1000;

/** Whole seconds left until `isoTime` (never negative); null when there is no deadline. */
export function useCountdown(isoTime: string | null): number | null {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!isoTime) return;
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, [isoTime]);

  if (!isoTime) return null;
  return Math.max(0, Math.ceil((new Date(isoTime).getTime() - now) / MS_PER_SECOND));
}
