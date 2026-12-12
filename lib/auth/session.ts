import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "cob_host_session";
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

interface SessionPayload {
  sub: string;
  exp: number;
}

function sign(data: string, secret: string): string {
  return createHmac("sha256", secret).update(data).digest("base64url");
}

export function createSessionToken(username: string, secret: string, now: Date): string {
  const payload: SessionPayload = { sub: username, exp: now.getTime() + SESSION_TTL_MS };
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${data}.${sign(data, secret)}`;
}

function hasValidSignature(data: string, signature: string, secret: string): boolean {
  const expected = Buffer.from(sign(data, secret));
  const actual = Buffer.from(signature);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function parsePayload(data: string): SessionPayload | undefined {
  try {
    const parsed: unknown = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    const candidate = parsed as Partial<SessionPayload>;
    return typeof candidate.sub === "string" && typeof candidate.exp === "number"
      ? { sub: candidate.sub, exp: candidate.exp }
      : undefined;
  } catch {
    return undefined; // A malformed token is simply an invalid session.
  }
}

/** True only for an unexpired token signed with `secret` for `username`. */
export function isValidSessionToken(token: string, username: string, secret: string, now: Date): boolean {
  const [data, signature, ...rest] = token.split(".");
  if (!data || !signature || rest.length > 0) return false;
  if (!hasValidSignature(data, signature, secret)) return false;
  const payload = parsePayload(data);
  return payload !== undefined && payload.sub === username && payload.exp > now.getTime();
}
