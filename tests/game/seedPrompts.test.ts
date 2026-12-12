import { describe, expect, it } from "vitest";
import { SEED_PROMPTS } from "@/lib/game/seedPrompts";

describe("default ideas", () => {
  it("has 10 challenges and 8 questions, with no duplicates", () => {
    expect(SEED_PROMPTS.filter((p) => p.type === "reto")).toHaveLength(10);
    expect(SEED_PROMPTS.filter((p) => p.type === "pregunta")).toHaveLength(8);
    expect(new Set(SEED_PROMPTS.map((p) => p.text)).size).toBe(SEED_PROMPTS.length);
  });

  it("no longer includes the ideas the organizer removed", () => {
    const texts = SEED_PROMPTS.map((p) => p.text).join("\n");
    for (const removed of ["estado de WhatsApp", "peinado ridículo", "Las Vegas", "dormido en su propia fiesta", "GPS", "olvide el nombre"]) {
      expect(texts).not.toContain(removed);
    }
  });

  it("stores questions without the fixed prefix", () => {
    expect(SEED_PROMPTS.filter((p) => p.type === "pregunta").every((p) => !p.text.startsWith("¿"))).toBe(true);
  });
});
