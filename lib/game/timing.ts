import { SPIN_DURATION_MS } from "./constants";
import type { PromptType, RoundStatus } from "./types";

export interface RoundTiming {
  status: RoundStatus;
  reveal_at: string;
  closes_at: string;
}

const SECOND_MS = 1000;

function addMs(date: Date, ms: number): Date {
  return new Date(date.getTime() + ms);
}

/** A challenge spins the roulette first; a question goes straight to voting. */
export function initialRoundTiming(type: PromptType, now: Date, voteSeconds: number): RoundTiming {
  const revealAt = type === "reto" ? addMs(now, SPIN_DURATION_MS) : now;
  return {
    status: type === "reto" ? "spinning" : "voting",
    reveal_at: revealAt.toISOString(),
    closes_at: addMs(revealAt, voteSeconds * SECOND_MS).toISOString(),
  };
}

/** When the host swaps the idea, voting starts over right away (no new spin). */
export function restartedVotingTiming(now: Date, voteSeconds: number): Omit<RoundTiming, "status"> {
  return {
    reveal_at: now.toISOString(),
    closes_at: addMs(now, voteSeconds * SECOND_MS).toISOString(),
  };
}

export function isDue(isoTime: string | null, now: Date): boolean {
  return isoTime !== null && now.getTime() >= new Date(isoTime).getTime();
}
