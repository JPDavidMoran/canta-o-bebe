import { TooManyRequestsError } from "@/lib/errors";

export const MAX_LOGIN_FAILURES = 5;
export const LOGIN_BLOCK_MS = 60 * 1000;

interface AttemptState {
  failures: number;
  blockedUntil: number;
}

export interface LoginRateLimiter {
  assertAllowed(key: string): void;
  recordFailure(key: string): void;
  recordSuccess(key: string): void;
}

/** In-memory limiter: enough for the single app instance this game runs on. */
export function createLoginRateLimiter(now: () => number = Date.now): LoginRateLimiter {
  const attempts = new Map<string, AttemptState>();
  return {
    assertAllowed(key) {
      const state = attempts.get(key);
      if (state && state.blockedUntil > now()) {
        throw new TooManyRequestsError("Demasiados intentos. Espera un minuto.");
      }
    },
    recordFailure(key) {
      const failures = (attempts.get(key)?.failures ?? 0) + 1;
      const blocked = failures >= MAX_LOGIN_FAILURES;
      attempts.set(key, { failures: blocked ? 0 : failures, blockedUntil: blocked ? now() + LOGIN_BLOCK_MS : 0 });
    },
    recordSuccess(key) {
      attempts.delete(key);
    },
  };
}
