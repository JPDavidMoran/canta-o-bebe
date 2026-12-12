import { GameRuleError } from "@/lib/errors";
import type { Rng } from "./types";

export function pickRandom<T>(items: readonly T[], rng: Rng): T {
  const item = items[Math.floor(rng() * items.length)];
  if (item === undefined) throw new GameRuleError("No hay elementos para elegir");
  return item;
}

export function pickWeighted<T>(items: readonly T[], weightOf: (item: T) => number, rng: Rng): T {
  const total = items.reduce((sum, item) => sum + weightOf(item), 0);
  if (items.length === 0 || total <= 0) throw new GameRuleError("No hay elementos para elegir");
  let remaining = rng() * total;
  for (const item of items) {
    remaining -= weightOf(item);
    if (remaining < 0) return item;
  }
  return items[items.length - 1] as T;
}
