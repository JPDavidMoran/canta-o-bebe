import { timingSafeEqual } from "node:crypto";
import { verifyPassword } from "./password";

export interface HostCredentials {
  username: string;
  passwordHash: string;
}

function sameText(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function areValidHostCredentials(username: string, password: string, expected: HostCredentials): boolean {
  const passwordOk = verifyPassword(password, expected.passwordHash);
  return sameText(username, expected.username) && passwordOk;
}
