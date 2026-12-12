import { UnauthorizedError } from "@/lib/errors";
import { areValidHostCredentials, type HostCredentials } from "@/lib/auth/hostCredentials";
import type { LoginRateLimiter } from "@/lib/auth/loginRateLimiter";
import { createSessionToken, isValidSessionToken } from "@/lib/auth/session";
import { logger } from "@/lib/logger";

export interface HostAuthDeps {
  credentials: HostCredentials;
  sessionSecret: string;
  limiter: LoginRateLimiter;
  now: () => Date;
}

export function createHostAuthService({ credentials, sessionSecret, limiter, now }: HostAuthDeps) {
  return {
    /** Returns a session token; throws on bad credentials or too many attempts. */
    login(username: string, password: string, clientKey: string): string {
      limiter.assertAllowed(clientKey);
      if (!areValidHostCredentials(username, password, credentials)) {
        limiter.recordFailure(clientKey);
        logger.warning("host login failed", { clientKey });
        throw new UnauthorizedError("Usuario o contraseña incorrectos");
      }
      limiter.recordSuccess(clientKey);
      logger.info("host logged in", { clientKey });
      return createSessionToken(credentials.username, sessionSecret, now());
    },

    isAuthenticated(token: string | undefined): boolean {
      return token !== undefined && isValidSessionToken(token, credentials.username, sessionSecret, now());
    },
  };
}

export type HostAuthService = ReturnType<typeof createHostAuthService>;
