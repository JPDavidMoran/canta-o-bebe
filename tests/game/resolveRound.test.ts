import { describe, expect, it } from "vitest";
import { resolveChallenge, resolveQuestion, resolveRound } from "@/lib/game/resolveRound";
import { makeVote } from "../helpers/factories";

const pass = (id: string) => makeVote(id, { passed: true });
const fail = (id: string) => makeVote(id, { passed: false });
const voteFor = (voter: string, target: string) => makeVote(voter, { voted_player_id: target });

describe("resolveChallenge", () => {
  it("fails only when 'no cumplió' votes outnumber 'cumplió'", () => {
    expect(resolveChallenge([fail("a"), fail("b"), pass("c")])).toBe("fail");
    expect(resolveChallenge([pass("a"), pass("b"), fail("c")])).toBe("pass");
  });

  it("treats a tie and no votes as passed", () => {
    expect(resolveChallenge([pass("a"), fail("b")])).toBe("pass");
    expect(resolveChallenge([])).toBe("pass");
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
    expect(resolveRound({ type: "pregunta" }, [voteFor("a", "x")])).toEqual({ winners: ["x"] });
  });
});
