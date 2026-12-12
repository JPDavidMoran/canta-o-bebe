import { describe, expect, it } from "vitest";
import { challengeMajority, resolveChallenge, resolveQuestion, resolveRound } from "@/lib/game/resolveRound";
import { GameRuleError } from "@/lib/errors";
import { makeVote } from "../helpers/factories";

const pass = (id: string) => makeVote(id, { passed: true });
const fail = (id: string) => makeVote(id, { passed: false });
const voteFor = (voter: string, target: string) => makeVote(voter, { voted_player_id: target });

describe("challengeMajority", () => {
  it("returns the side with more votes", () => {
    expect(challengeMajority([fail("a"), fail("b"), pass("c")])).toBe("fail");
    expect(challengeMajority([pass("a"), pass("b"), fail("c")])).toBe("pass");
  });

  it("has no majority on a tie or with no votes", () => {
    expect(challengeMajority([pass("a"), fail("b")])).toBeNull();
    expect(challengeMajority([])).toBeNull();
  });
});

describe("resolveChallenge", () => {
  it("follows the majority, whatever the host picked", () => {
    expect(resolveChallenge([fail("a")], "pass")).toBe("fail");
    expect(resolveChallenge([pass("a")], null)).toBe("pass");
  });

  it("uses the host's decision on a tie or with no votes", () => {
    expect(resolveChallenge([pass("a"), fail("b")], "fail")).toBe("fail");
    expect(resolveChallenge([], "pass")).toBe("pass");
  });

  it("fails when there is no majority and the host did not decide", () => {
    expect(() => resolveChallenge([], null)).toThrow(GameRuleError);
  });
});

describe("resolveQuestion", () => {
  it("returns the most voted player", () => {
    expect(resolveQuestion([voteFor("a", "x"), voteFor("b", "x"), voteFor("c", "y")])).toEqual(["x"]);
  });

  it("returns every tied player", () => {
    expect(resolveQuestion([voteFor("a", "x"), voteFor("b", "y")]).sort()).toEqual(["x", "y"]);
  });

  it("returns nobody when there are no votes", () => {
    expect(resolveQuestion([])).toEqual([]);
  });

  it("counts a vote for oneself", () => {
    expect(resolveQuestion([voteFor("a", "a")])).toEqual(["a"]);
  });
});

describe("resolveRound", () => {
  it("builds the result shape by round type", () => {
    expect(resolveRound({ type: "reto" }, [fail("a")])).toEqual({ outcome: "fail" });
    expect(resolveRound({ type: "reto" }, [], "pass")).toEqual({ outcome: "pass" });
    expect(resolveRound({ type: "pregunta" }, [voteFor("a", "x")])).toEqual({ winners: ["x"] });
  });
});
