import { GameRuleError } from "@/lib/errors";
import { GUEST_PROMPT_WEIGHT, PRELOADED_PROMPT_WEIGHT } from "./constants";
import { pickWeighted } from "./random";
import type { Prompt, PromptType, Rng } from "./types";

export interface PromptPick {
  chosen: Prompt;
  /** True when every prompt of this type was used, so they all become available again. */
  resetUsed: boolean;
}

function promptWeight(prompt: Prompt): number {
  return prompt.author_id ? GUEST_PROMPT_WEIGHT : PRELOADED_PROMPT_WEIGHT;
}

export function pickPrompt(
  prompts: readonly Prompt[],
  type: PromptType,
  rng: Rng,
  excludeIds: readonly string[] = [],
): PromptPick {
  const candidates = prompts.filter((p) => p.type === type && !excludeIds.includes(p.id));
  if (candidates.length === 0) throw new GameRuleError(`No quedan ideas de tipo "${type}"`);

  const unused = candidates.filter((prompt) => !prompt.used);
  const resetUsed = unused.length === 0;
  const pool = resetUsed ? candidates : unused;
  return { chosen: pickWeighted(pool, promptWeight, rng), resetUsed };
}
