import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const SCHEME = "scrypt";
const SALT_BYTES = 16;
const KEY_BYTES = 64;
const SEPARATOR = ":";

/** Format: `scrypt:<saltHex>:<keyHex>`. No `$`, so it survives `.env` variable expansion. */
export function hashPassword(password: string): string {
  if (password.length === 0) throw new Error("La contraseña no puede estar vacía");
  const salt = randomBytes(SALT_BYTES);
  const key = scryptSync(password, salt, KEY_BYTES);
  return [SCHEME, salt.toString("hex"), key.toString("hex")].join(SEPARATOR);
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [scheme, saltHex, keyHex] = storedHash.split(SEPARATOR);
  if (scheme !== SCHEME || !saltHex || !keyHex) throw new Error("HOST_PASSWORD_HASH tiene un formato inválido");
  const expected = Buffer.from(keyHex, "hex");
  const actual = scryptSync(password, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}
