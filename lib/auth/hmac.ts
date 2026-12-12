import { createHmac, timingSafeEqual } from "node:crypto";

export function signHmac(data: string, secret: string): string {
  return createHmac("sha256", secret).update(data).digest("base64url");
}

/** Constant-time check, so a wrong signature leaks nothing through response timing. */
export function matchesHmac(data: string, signature: string, secret: string): boolean {
  const expected = Buffer.from(signHmac(data, secret));
  const actual = Buffer.from(signature);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
