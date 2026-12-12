import { matchesHmac, signHmac } from "./hmac";

/** Player ids are public (anyone can read the players table); the token proves who you are. */
const PLAYER_TOKEN_PREFIX = "player:";

function signedData(playerId: string): string {
  return `${PLAYER_TOKEN_PREFIX}${playerId}`;
}

/** Stateless: the server re-derives it, so nothing new is stored in the database. */
export function createPlayerToken(playerId: string, secret: string): string {
  return signHmac(signedData(playerId), secret);
}

export function isValidPlayerToken(token: string | undefined, playerId: string, secret: string): boolean {
  return token !== undefined && token.length > 0 && matchesHmac(signedData(playerId), token, secret);
}
