/** What a phone needs to act as its player: the public id and the token from joining. */
export interface PlayerSession {
  playerId: string;
  token: string;
}

export function isPlayerSession(value: unknown): value is PlayerSession {
  const candidate = value as Partial<PlayerSession> | null;
  return typeof candidate?.playerId === "string" && typeof candidate.token === "string";
}
