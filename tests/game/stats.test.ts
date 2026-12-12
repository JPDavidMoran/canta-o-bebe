import { describe, expect, it } from "vitest";
import { invertDeltas, statDeltas } from "@/lib/game/stats";

describe("statDeltas", () => {
  it("adds a song and a shot when a challenge fails", () => {
    expect(statDeltas({ target_player_id: "a" }, { outcome: "fail" })).toEqual([
      { playerId: "a", songs: 1, shots: 1, challenges_done: 0 },
    ]);
  });

  it("adds a completed challenge when it passes", () => {
    expect(statDeltas({ target_player_id: "a" }, { outcome: "pass" })).toEqual([
      { playerId: "a", songs: 0, shots: 0, challenges_done: 1 },
    ]);
  });

  it("adds a song to every question winner", () => {
    expect(statDeltas({ target_player_id: null }, { winners: ["x", "y"] })).toEqual([
      { playerId: "x", songs: 1, shots: 0, challenges_done: 0 },
      { playerId: "y", songs: 1, shots: 0, challenges_done: 0 },
    ]);
  });

  it("returns nothing without a target or winners", () => {
    expect(statDeltas({ target_player_id: null }, { outcome: "fail" })).toEqual([]);
    expect(statDeltas({ target_player_id: null }, { winners: [] })).toEqual([]);
  });
});

describe("invertDeltas", () => {
  it("negates every counter", () => {
    expect(invertDeltas([{ playerId: "a", songs: 1, shots: 1, challenges_done: 0 }])).toEqual([
      { playerId: "a", songs: -1, shots: -1, challenges_done: -0 },
    ]);
  });
});
