"use client";

import { useCountdown } from "@/lib/client/useCountdown";

export function Countdown({ until, large = false }: { until: string | null; large?: boolean }) {
  const seconds = useCountdown(until);
  if (seconds === null) return null;
  return <span className={`font-display tabular-nums ${large ? "text-5xl" : "text-xl"}`}>⏱ {seconds}s</span>;
}
