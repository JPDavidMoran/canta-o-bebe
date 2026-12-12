import { describe, expect, it } from "vitest";
import { generateRoomCode, normalizeRoomCode } from "@/lib/game/roomCode";
import { sequenceRng } from "../helpers/factories";

describe("generateRoomCode", () => {
  it("returns 4 uppercase letters without I or O", () => {
    for (let i = 0; i < 50; i += 1) {
      expect(generateRoomCode(Math.random)).toMatch(/^[A-HJ-NP-Z]{4}$/);
    }
  });

  it("is deterministic for a given rng", () => {
    expect(generateRoomCode(sequenceRng(0))).toBe("AAAA");
    expect(generateRoomCode(sequenceRng(0.999))).toBe("ZZZZ");
  });
});

describe("normalizeRoomCode", () => {
  it("uppercases and trims", () => {
    expect(normalizeRoomCode(" krao ")).toBe("KRAO");
  });
});
