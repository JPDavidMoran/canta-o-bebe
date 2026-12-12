import type { PromptType, Rng, SpinKind } from "./types";

const COIN_FLIP_THRESHOLD = 0.5;

export function chooseRoundType(kind: SpinKind, rng: Rng): PromptType {
  if (kind !== "aleatorio") return kind;
  return rng() < COIN_FLIP_THRESHOLD ? "reto" : "pregunta";
}
