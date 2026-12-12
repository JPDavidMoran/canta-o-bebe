import { describe, expect, it } from "vitest";
import { createPlayerToken, isValidPlayerToken } from "@/lib/auth/playerToken";
import { createSessionToken, isValidSessionToken } from "@/lib/auth/session";

const SECRET = "x".repeat(32);
const OTHER_SECRET = "y".repeat(32);

describe("player token", () => {
  it("accepts the token issued for that player", () => {
    expect(isValidPlayerToken(createPlayerToken("player-1", SECRET), "player-1", SECRET)).toBe(true);
  });

  it("rejects it for another player", () => {
    expect(isValidPlayerToken(createPlayerToken("player-1", SECRET), "player-2", SECRET)).toBe(false);
  });

  it("rejects a token signed with another secret", () => {
    expect(isValidPlayerToken(createPlayerToken("player-1", OTHER_SECRET), "player-1", SECRET)).toBe(false);
  });

  it("rejects missing, empty and malformed tokens", () => {
    expect(isValidPlayerToken(undefined, "player-1", SECRET)).toBe(false);
    expect(isValidPlayerToken("", "player-1", SECRET)).toBe(false);
    expect(isValidPlayerToken("not-a-token", "player-1", SECRET)).toBe(false);
  });

  it("is never accepted as a host session, and vice versa", () => {
    const now = new Date("2026-12-11T20:00:00.000Z");
    expect(isValidSessionToken(createPlayerToken("admin", SECRET), "admin", SECRET, now)).toBe(false);
    expect(isValidPlayerToken(createSessionToken("admin", SECRET, now), "admin", SECRET)).toBe(false);
  });
});
