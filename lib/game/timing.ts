import { SPIN_DURATION_MS } from "./constants";
import type { PromptType, RoundStatus } from "./types";

export interface RoundTiming {
  status: RoundStatus;
  reveal_at: string;
  /** Null for challenges: they stay open until the host ends them. */
  closes_at: string | null;
}

const SECOND_MS = 1000;

function addMs(date: Date, ms: number): Date {
  return new Date(date.getTime() + ms);
}

function votingDeadline(type: PromptType, from: Date, voteSeconds: number): string | null {
  return type === "reto" ? null : addMs(from, voteSeconds * SECOND_MS).toISOString();
}

/** A challenge spins the roulette first; a question goes straight to a timed vote. */
export function initialRoundTiming(type: PromptType, now: Date, voteSeconds: number): RoundTiming {
  const revealAt = type === "reto" ? addMs(now, SPIN_DURATION_MS) : now;
  return {
    status: type === "reto" ? "spinning" : "voting",
    reveal_at: revealAt.toISOString(),
    closes_at: votingDeadline(type, revealAt, voteSeconds),
  };
}

/** When the host swaps the idea, voting starts over right away (no new spin). */
export function restartedVotingTiming(type: PromptType, now: Date, voteSeconds: number): Omit<RoundTiming, "status"> {
  return { reveal_at: now.toISOString(), closes_at: votingDeadline(type, now, voteSeconds) };
}

export function isDue(isoTime: string | null, now: Date): boolean {
  return isoTime !== null && now.getTime() >= new Date(isoTime).getTime();
}
