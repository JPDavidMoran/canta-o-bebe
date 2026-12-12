import { describe, expect, it } from "vitest";
import { initialRoundTiming, isDue, restartedVotingTiming } from "@/lib/game/timing";

const NOW = new Date("2026-12-11T20:00:00.000Z");

describe("initialRoundTiming", () => {
  it("spins 4 s before a challenge, which has no voting deadline", () => {
    expect(initialRoundTiming("reto", NOW, 30)).toEqual({
      status: "spinning",
      reveal_at: "2026-12-11T20:00:04.000Z",
      closes_at: null,
    });
  });

  it("opens voting right away for a question", () => {
    expect(initialRoundTiming("pregunta", NOW, 30)).toEqual({
      status: "voting",
      reveal_at: "2026-12-11T20:00:00.000Z",
      closes_at: "2026-12-11T20:00:30.000Z",
    });
  });
});

describe("restartedVotingTiming", () => {
  it("restarts the full voting window from now for a question", () => {
    expect(restartedVotingTiming("pregunta", NOW, 45)).toEqual({
      reveal_at: "2026-12-11T20:00:00.000Z",
      closes_at: "2026-12-11T20:00:45.000Z",
    });
  });

  it("keeps a challenge without deadline", () => {
    expect(restartedVotingTiming("reto", NOW, 45)).toEqual({ reveal_at: "2026-12-11T20:00:00.000Z", closes_at: null });
  });
});

describe("isDue", () => {
  it("is due at and after the time, never for null", () => {
    expect(isDue("2026-12-11T20:00:00.000Z", NOW)).toBe(true);
    expect(isDue("2026-12-11T20:00:00.001Z", NOW)).toBe(false);
    expect(isDue(null, NOW)).toBe(false);
  });
});
