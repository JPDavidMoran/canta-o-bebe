import { ValidationError } from "@/lib/errors";
import { MAX_NAME_LENGTH } from "./constants";

export function normalizeName(raw: string): string {
  const name = raw.trim().replace(/\s+/g, " ");
  if (name.length === 0) throw new ValidationError("El nombre no puede estar vacío");
  if (name.length > MAX_NAME_LENGTH) {
    throw new ValidationError(`El nombre no puede tener más de ${MAX_NAME_LENGTH} caracteres`);
  }
  return name;
}

/** Returns `name`, or `name 2`, `name 3`… if it is already taken (ignoring case). */
export function uniqueName(name: string, existingNames: readonly string[]): string {
  const taken = new Set(existingNames.map((existing) => existing.toLocaleLowerCase()));
  if (!taken.has(name.toLocaleLowerCase())) return name;
  let suffix = 2;
  while (taken.has(`${name} ${suffix}`.toLocaleLowerCase())) suffix += 1;
  return `${name} ${suffix}`;
}
