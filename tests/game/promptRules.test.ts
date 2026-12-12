import { describe, expect, it } from "vitest";
import { assertCanManagePrompt } from "@/lib/game/promptRules";
import { GameRuleError } from "@/lib/errors";
import { makePlayer, makePrompt } from "../helpers/factories";

describe("assertCanManagePrompt", () => {
  const author = makePlayer("ana");
  const own = makePrompt("p1", { author_id: "ana" });

  it("lets the author manage an idea that has not come up yet", () => {
    expect(() => assertCanManagePrompt(own, author)).not.toThrow();
  });

  it("rejects someone else's idea and preloaded ideas", () => {
    expect(() => assertCanManagePrompt(own, makePlayer("beto"))).toThrow(GameRuleError);
    expect(() => assertCanManagePrompt(makePrompt("p2"), author)).toThrow(GameRuleError);
  });

  it("rejects an idea that already came up", () => {
    expect(() => assertCanManagePrompt({ ...own, used: true }, author)).toThrow(GameRuleError);
  });

  it("rejects a kicked author or another room", () => {
    expect(() => assertCanManagePrompt(own, { ...author, active: false })).toThrow(GameRuleError);
    expect(() => assertCanManagePrompt({ ...own, room_id: "other" }, author)).toThrow(GameRuleError);
  });
});
