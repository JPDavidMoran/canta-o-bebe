import { describe, expect, it } from "vitest";
import { ballotKey, pendingVoterIds, roundDeadline } from "@/lib/game/roundFlow";
import { makePlayer, makeRound, makeVote } from "../helpers/factories";

const players = [makePlayer("a"), makePlayer("b"), makePlayer("c"), makePlayer("gone", { active: false })];

describe("roundDeadline", () => {
  it("is the reveal time while the roulette spins", () => {
    expect(roundDeadline(makeRound({ status: "spinning", reveal_at: "2026-12-11T20:00:04.000Z" }))).toBe("2026-12-11T20:00:04.000Z");
  });

  it("is the closing time of an open question", () => {
    const question = makeRound({ type: "pregunta", status: "voting", closes_at: "2026-12-11T20:00:30.000Z" });
    expect(roundDeadline(question)).toBe("2026-12-11T20:00:30.000Z");
  });

  it("is null for a challenge in play: only the host ends it", () => {
    expect(roundDeadline(makeRound({ status: "revealed", closes_at: null }))).toBeNull();
  });

  it("is null once the round is over", () => {
    expect(roundDeadline(makeRound({ status: "result" }))).toBeNull();
    expect(roundDeadline(makeRound({ status: "skipped" }))).toBeNull();
  });
});

describe("pendingVoterIds", () => {
  it("lists eligible players who have not voted, in player order", () => {
    const question = makeRound({ type: "pregunta", status: "voting", target_player_id: null });
    expect(pendingVoterIds(question, players, [makeVote("b")])).toEqual(["a", "c"]);
  });

  it("leaves out the challenge target and inactive players", () => {
    expect(pendingVoterIds(makeRound(), players, [])).toEqual(["b", "c"]);
  });

  it("is empty when everyone voted or nobody can vote", () => {
    expect(pendingVoterIds(makeRound(), players, [makeVote("b"), makeVote("c")])).toEqual([]);
    expect(pendingVoterIds(makeRound(), [], [])).toEqual([]);
  });
});

describe("ballotKey", () => {
  it("stays the same for the same round and idea", () => {
    expect(ballotKey(makeRound())).toBe(ballotKey(makeRound()));
  });

  it("changes when the host swaps the idea, because votes start over", () => {
    const before = makeRound();
    const swapped = makeRound({ prompt_id: "p2", reveal_at: "2026-12-11T20:00:20.000Z" });
    expect(ballotKey(swapped)).not.toBe(ballotKey(before));
  });

  it("changes between rounds", () => {
    expect(ballotKey(makeRound({ id: "round-2" }))).not.toBe(ballotKey(makeRound()));
  });
});
