import { describe, expect, it } from "vitest";
import { pickPlayer } from "@/lib/game/pickPlayer";
import { GameRuleError } from "@/lib/errors";
import { makePlayer, sequenceRng } from "../helpers/factories";

describe("pickPlayer", () => {
  it("picks only among active players not yet picked in sin_repetir", () => {
    const players = [makePlayer("a", { picked_in_cycle: true }), makePlayer("b"), makePlayer("c", { active: false })];
    const pick = pickPlayer(players, "sin_repetir", sequenceRng(0));
    expect(pick).toEqual({ chosen: players[1], resetCycle: false });
  });

  it("restarts the cycle with all active players when everyone was picked", () => {
    const players = [makePlayer("a", { picked_in_cycle: true }), makePlayer("b", { picked_in_cycle: true })];
    const pick = pickPlayer(players, "sin_repetir", sequenceRng(0.99));
    expect(pick.resetCycle).toBe(true);
    expect(pick.chosen.id).toBe("b");
  });

  it("can pick an already picked player in con_repetir", () => {
    const players = [makePlayer("a", { picked_in_cycle: true })];
    expect(pickPlayer(players, "con_repetir", sequenceRng(0))).toEqual({ chosen: players[0], resetCycle: false });
  });

  it("ignores inactive players even when restarting the cycle", () => {
    const players = [makePlayer("a", { picked_in_cycle: true }), makePlayer("b", { active: false })];
    expect(pickPlayer(players, "sin_repetir", sequenceRng(0.99)).chosen.id).toBe("a");
  });

  it("fails when there are no active players", () => {
    expect(() => pickPlayer([], "sin_repetir", sequenceRng(0))).toThrow(GameRuleError);
    expect(() => pickPlayer([makePlayer("a", { active: false })], "con_repetir", sequenceRng(0))).toThrow(GameRuleError);
  });
});
