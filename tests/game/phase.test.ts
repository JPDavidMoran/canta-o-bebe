import { describe, expect, it } from "vitest";
import { joinNames, playerName, roomPhase } from "@/lib/game/phase";
import { makePlayer } from "../helpers/factories";

describe("roomPhase", () => {
  it("maps room and round status to a screen", () => {
    expect(roomPhase({ status: "lobby" }, null)).toBe("lobby");
    expect(roomPhase({ status: "playing" }, { status: "spinning" })).toBe("spinning");
    expect(roomPhase({ status: "playing" }, { status: "revealed" })).toBe("challenge");
    expect(roomPhase({ status: "playing" }, { status: "voting" })).toBe("question");
    expect(roomPhase({ status: "playing" }, { status: "result" })).toBe("result");
    expect(roomPhase({ status: "playing" }, { status: "skipped" })).toBe("lobby");
  });

  it("shows the final ranking once the game is finished, whatever the round", () => {
    expect(roomPhase({ status: "finished" }, { status: "voting" })).toBe("finished");
  });
});

describe("names", () => {
  it("finds a player name with a fallback", () => {
    expect(playerName([makePlayer("a", { name: "Ana" })], "a")).toBe("Ana");
    expect(playerName([], "x")).toBe("Alguien");
  });

  it("joins names in Spanish", () => {
    expect(joinNames([])).toBe("");
    expect(joinNames(["Ana"])).toBe("Ana");
    expect(joinNames(["Ana", "Beto", "Caro"])).toBe("Ana, Beto y Caro");
  });
});
