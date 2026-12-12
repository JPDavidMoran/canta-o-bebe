import { describe, expect, it } from "vitest";
import { allVoted, assertCanVote, eligibleVoterIds, nextTransition } from "@/lib/game/voting";
import { chooseRoundType } from "@/lib/game/chooseRoundType";
import { GameRuleError } from "@/lib/errors";
import { makePlayer, makeRound, makeVote, sequenceRng } from "../helpers/factories";

const players = [makePlayer("a"), makePlayer("b"), makePlayer("c"), makePlayer("gone", { active: false })];
const BEFORE_CLOSE = new Date("2026-12-11T20:00:10.000Z");
const AFTER_CLOSE = new Date("2026-12-11T20:00:31.000Z");

describe("eligibleVoterIds", () => {
  it("excludes the target and inactive players in a challenge", () => {
    expect(eligibleVoterIds(makeRound(), players)).toEqual(["b", "c"]);
  });

  it("includes everyone active in a question", () => {
    expect(eligibleVoterIds(makeRound({ type: "pregunta", target_player_id: null }), players)).toEqual(["a", "b", "c"]);
  });
});

describe("allVoted", () => {
  it("is true only when every eligible voter voted", () => {
    expect(allVoted(makeRound(), players, [makeVote("b")])).toBe(false);
    expect(allVoted(makeRound(), players, [makeVote("b"), makeVote("c")])).toBe(true);
  });

  it("is false when nobody can vote", () => {
    expect(allVoted(makeRound(), [makePlayer("a")], [])).toBe(false);
  });
});

describe("nextTransition", () => {
  it("reveals a spinning round once reveal_at passed", () => {
    const round = makeRound({ status: "spinning", reveal_at: "2026-12-11T20:00:04.000Z" });
    expect(nextTransition(round, players, [], new Date("2026-12-11T20:00:03.000Z"))).toBeNull();
    expect(nextTransition(round, players, [], new Date("2026-12-11T20:00:04.000Z"))).toBe("reveal");
  });

  it("closes a question when time is up or everyone voted", () => {
    const question = makeRound({ type: "pregunta", status: "voting", target_player_id: null });
    const everyone = ["a", "b", "c"].map((id) => makeVote(id));
    expect(nextTransition(question, players, [], BEFORE_CLOSE)).toBeNull();
    expect(nextTransition(question, players, [], AFTER_CLOSE)).toBe("close");
    expect(nextTransition(question, players, everyone, BEFORE_CLOSE)).toBe("close");
  });

  it("never closes a challenge on its own: only the host ends it", () => {
    const challenge = makeRound({ closes_at: null });
    expect(nextTransition(challenge, players, [makeVote("b"), makeVote("c")], AFTER_CLOSE)).toBeNull();
    expect(nextTransition(makeRound(), players, [], AFTER_CLOSE)).toBeNull();
  });

  it("does nothing for finished rounds", () => {
    expect(nextTransition(makeRound({ status: "result" }), players, [], AFTER_CLOSE)).toBeNull();
    expect(nextTransition(makeRound({ status: "skipped" }), players, [], AFTER_CLOSE)).toBeNull();
  });
});

describe("assertCanVote", () => {
  const challenge = makeRound();
  const question = makeRound({ type: "pregunta", status: "voting", target_player_id: null });

  it("accepts valid votes, including voting for oneself in a question", () => {
    expect(() => assertCanVote(challenge, players[1]!, { passed: true }, players)).not.toThrow();
    expect(() => assertCanVote(question, players[0]!, { votedPlayerId: "a" }, players)).not.toThrow();
  });

  it("rejects the target voting on their own challenge", () => {
    expect(() => assertCanVote(challenge, players[0]!, { passed: true }, players)).toThrow(GameRuleError);
  });

  it("rejects votes when voting is not open", () => {
    const closed = makeRound({ status: "result" });
    expect(() => assertCanVote(closed, players[1]!, { passed: true }, players)).toThrow(GameRuleError);
  });

  it("rejects the wrong kind of vote and inactive players", () => {
    expect(() => assertCanVote(challenge, players[1]!, { votedPlayerId: "a" }, players)).toThrow(GameRuleError);
    expect(() => assertCanVote(question, players[0]!, { passed: true }, players)).toThrow(GameRuleError);
    expect(() => assertCanVote(question, players[0]!, { votedPlayerId: "gone" }, players)).toThrow(GameRuleError);
    expect(() => assertCanVote(question, players[3]!, { votedPlayerId: "a" }, players)).toThrow(GameRuleError);
  });
});

describe("chooseRoundType", () => {
  it("keeps an explicit type and flips a coin for aleatorio", () => {
    expect(chooseRoundType("pregunta", sequenceRng(0))).toBe("pregunta");
    expect(chooseRoundType("aleatorio", sequenceRng(0.2))).toBe("reto");
    expect(chooseRoundType("aleatorio", sequenceRng(0.7))).toBe("pregunta");
  });
});
