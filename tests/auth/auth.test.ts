import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSessionToken, isValidSessionToken, SESSION_TTL_MS } from "@/lib/auth/session";
import { createLoginRateLimiter, LOGIN_BLOCK_MS, MAX_LOGIN_FAILURES } from "@/lib/auth/loginRateLimiter";
import { areValidHostCredentials } from "@/lib/auth/hostCredentials";
import { TooManyRequestsError } from "@/lib/errors";

const SECRET = "x".repeat(32);
const NOW = new Date("2026-12-11T20:00:00.000Z");

describe("password", () => {
  const hash = hashPassword("fiesta123");

  it("verifies the right password and rejects a wrong one", () => {
    expect(verifyPassword("fiesta123", hash)).toBe(true);
    expect(verifyPassword("fiesta124", hash)).toBe(false);
  });

  it("produces a hash without $ and with a random salt", () => {
    expect(hash).not.toContain("$");
    expect(hashPassword("fiesta123")).not.toBe(hash);
  });

  it("fails fast on a malformed stored hash or empty password", () => {
    expect(() => verifyPassword("a", "bcrypt:abc")).toThrow();
    expect(() => hashPassword("")).toThrow();
  });
});

describe("session token", () => {
  const token = createSessionToken("host", SECRET, NOW);

  it("accepts a fresh token for the same user", () => {
    expect(isValidSessionToken(token, "host", SECRET, NOW)).toBe(true);
  });

  it("rejects expired, foreign or tampered tokens", () => {
    expect(isValidSessionToken(token, "host", SECRET, new Date(NOW.getTime() + SESSION_TTL_MS))).toBe(false);
    expect(isValidSessionToken(token, "otro", SECRET, NOW)).toBe(false);
    expect(isValidSessionToken(token, "host", "y".repeat(32), NOW)).toBe(false);
    expect(isValidSessionToken(`${token}x`, "host", SECRET, NOW)).toBe(false);
    expect(isValidSessionToken("garbage", "host", SECRET, NOW)).toBe(false);
    expect(isValidSessionToken("", "host", SECRET, NOW)).toBe(false);
  });
});

describe("login rate limiter", () => {
  it("blocks after the maximum failures and unblocks after the wait", () => {
    let time = 0;
    const limiter = createLoginRateLimiter(() => time);
    for (let i = 0; i < MAX_LOGIN_FAILURES; i += 1) {
      limiter.assertAllowed("ip");
      limiter.recordFailure("ip");
    }
    expect(() => limiter.assertAllowed("ip")).toThrow(TooManyRequestsError);
    expect(() => limiter.assertAllowed("other-ip")).not.toThrow();
    time += LOGIN_BLOCK_MS;
    expect(() => limiter.assertAllowed("ip")).not.toThrow();
  });

  it("resets the count after a success", () => {
    const limiter = createLoginRateLimiter(() => 0);
    for (let i = 0; i < MAX_LOGIN_FAILURES - 1; i += 1) limiter.recordFailure("ip");
    limiter.recordSuccess("ip");
    limiter.recordFailure("ip");
    expect(() => limiter.assertAllowed("ip")).not.toThrow();
  });
});

describe("host credentials", () => {
  const expected = { username: "host", passwordHash: hashPassword("secreta") };

  it("requires both the username and the password", () => {
    expect(areValidHostCredentials("host", "secreta", expected)).toBe(true);
    expect(areValidHostCredentials("Host", "secreta", expected)).toBe(false);
    expect(areValidHostCredentials("host", "otra", expected)).toBe(false);
  });
});
