import { describe, expect, it } from "vitest";
import { pickPrompt } from "@/lib/game/pickPrompt";
import { GameRuleError } from "@/lib/errors";
import { makePrompt, sequenceRng } from "../helpers/factories";

describe("pickPrompt", () => {
  it("picks only unused prompts of the requested type", () => {
    const prompts = [
      makePrompt("used", { used: true }),
      makePrompt("question", { type: "pregunta" }),
      makePrompt("fresh"),
    ];
    expect(pickPrompt(prompts, "reto", sequenceRng(0))).toEqual({ chosen: prompts[2], resetUsed: false });
  });

  it("resets when every prompt of the type was used", () => {
    const prompts = [makePrompt("a", { used: true }), makePrompt("b", { used: true })];
    const pick = pickPrompt(prompts, "reto", sequenceRng(0));
    expect(pick).toEqual({ chosen: prompts[0], resetUsed: true });
  });

  it("gives guest prompts double weight", () => {
    const prompts = [makePrompt("preloaded"), makePrompt("guest", { author_id: "player-1" })];
    // Total weight 3: [0, 1) preloaded, [1, 3) guest.
    expect(pickPrompt(prompts, "reto", sequenceRng(0.3)).chosen.id).toBe("preloaded");
    expect(pickPrompt(prompts, "reto", sequenceRng(0.34)).chosen.id).toBe("guest");
    expect(pickPrompt(prompts, "reto", sequenceRng(0.99)).chosen.id).toBe("guest");
  });

  it("never returns an excluded prompt", () => {
    const prompts = [makePrompt("current", { used: true }), makePrompt("b", { used: true })];
    const pick = pickPrompt(prompts, "reto", sequenceRng(0), ["current"]);
    expect(pick.chosen.id).toBe("b");
  });

  it("fails when no prompt of the type exists", () => {
    expect(() => pickPrompt([makePrompt("a")], "pregunta", sequenceRng(0))).toThrow(GameRuleError);
    expect(() => pickPrompt([makePrompt("a")], "reto", sequenceRng(0), ["a"])).toThrow(GameRuleError);
    expect(() => pickPrompt([], "reto", sequenceRng(0))).toThrow(GameRuleError);
  });
});
