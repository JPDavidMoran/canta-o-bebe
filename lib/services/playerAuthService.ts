import { createPlayerToken, isValidPlayerToken } from "@/lib/auth/playerToken";
import { UnauthorizedError } from "@/lib/errors";

export interface PlayerAuthDeps {
  secret: string;
}

/** Guests have no login: the token handed out on joining is what lets them act as their player. */
export function createPlayerAuthService({ secret }: PlayerAuthDeps) {
  return {
    issueToken(playerId: string): string {
      return createPlayerToken(playerId, secret);
    },

    assertPlayer(playerId: string, token: string | undefined): void {
      if (!isValidPlayerToken(token, playerId, secret)) {
        throw new UnauthorizedError("Tu sesión de jugador no es válida: vuelve a entrar a la sala");
      }
    },
  };
}

export type PlayerAuthService = ReturnType<typeof createPlayerAuthService>;
