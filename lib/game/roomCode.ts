import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from "./constants";
import { pickRandom } from "./random";
import type { Rng } from "./types";

export function generateRoomCode(rng: Rng): string {
  const letters = ROOM_CODE_ALPHABET.split("");
  return Array.from({ length: ROOM_CODE_LENGTH }, () => pickRandom(letters, rng)).join("");
}

export function normalizeRoomCode(raw: string): string {
  return raw.trim().toUpperCase();
}
