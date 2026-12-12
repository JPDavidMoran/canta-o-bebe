"use client";

import { useEffect } from "react";
import { roundDeadline } from "@/lib/game/roundFlow";
import type { Round } from "@/lib/game/types";
import { guestApi } from "./guestApi";

const CHECK_INTERVAL_MS = 1000;

/**
 * Asks the server to move the round on once its timer runs out. The TV and the host call
 * it on time; phones pass a grace delay so they only step in when those screens are asleep.
 * The server re-checks the time and only one caller wins, so extra calls are harmless.
 */
export function useRoundAdvancer(round: Round | null, graceMs = 0) {
  const roundId = round?.id;
  const deadline = round ? roundDeadline(round) : null;

  useEffect(() => {
    if (!roundId || !deadline) return;
    const dueMs = new Date(deadline).getTime() + graceMs;
    let inFlight = false;
    const timer = setInterval(async () => {
      if (inFlight || Date.now() < dueMs) return;
      inFlight = true;
      try {
        await guestApi.advance(roundId);
      } catch {
        // Retried on the next tick; a lost request must not stop the game.
      } finally {
        inFlight = false;
      }
    }, CHECK_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [roundId, deadline, graceMs]);
}
