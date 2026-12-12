"use client";

import { useEffect } from "react";
import type { Round } from "@/lib/game/types";
import { isVotingOpen } from "@/lib/game/voting";
import { guestApi } from "./guestApi";

const CHECK_INTERVAL_MS = 1000;

function dueTime(round: Round): string | null {
  if (round.status === "spinning") return round.reveal_at;
  return isVotingOpen(round) ? round.closes_at : null;
}

/**
 * Asks the server to move the round on once its timer runs out. Used by the TV and the
 * host; the server re-checks the time, so a fast clock or a double call is harmless.
 */
export function useRoundAdvancer(round: Round | null) {
  const roundId = round?.id;
  const due = round ? dueTime(round) : null;

  useEffect(() => {
    if (!roundId || !due) return;
    const dueMs = new Date(due).getTime();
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
  }, [roundId, due]);
}
