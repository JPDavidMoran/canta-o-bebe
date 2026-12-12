import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createThrottledNotifier } from "@/lib/realtime/throttledNotifier";

const WINDOW_MS = 300;

function setup(send: (roomId: string) => Promise<void> = async () => {}) {
  const sent: string[] = [];
  const failures: string[] = [];
  const notifier = createThrottledNotifier({
    windowMs: WINDOW_MS,
    send: async (roomId) => {
      sent.push(roomId);
      await send(roomId);
    },
    onError: (roomId) => failures.push(roomId),
  });
  return { notifier, sent, failures };
}

describe("throttledNotifier", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("sends the first change of a room right away", () => {
    const { notifier, sent } = setup();
    notifier.roomChanged("room-a");
    expect(sent).toEqual(["room-a"]);
  });

  it("collapses a burst inside the window into one trailing send", () => {
    const { notifier, sent } = setup();
    for (let i = 0; i < 16; i += 1) notifier.roomChanged("room-a");
    expect(sent).toEqual(["room-a"]);
    vi.advanceTimersByTime(WINDOW_MS);
    expect(sent).toEqual(["room-a", "room-a"]);
  });

  it("sends nothing at the end of a quiet window", () => {
    const { notifier, sent } = setup();
    notifier.roomChanged("room-a");
    vi.advanceTimersByTime(WINDOW_MS * 5);
    expect(sent).toEqual(["room-a"]);
  });

  it("never sends more than once per window during a long burst", () => {
    const { notifier, sent } = setup();
    const burstMs = 3000;
    for (let elapsed = 0; elapsed < burstMs; elapsed += 50) {
      notifier.roomChanged("room-a");
      vi.advanceTimersByTime(50);
    }
    vi.advanceTimersByTime(WINDOW_MS);
    expect(sent.length).toBeLessThanOrEqual(burstMs / WINDOW_MS + 1);
    expect(sent.length).toBeGreaterThanOrEqual(burstMs / WINDOW_MS);
  });

  it("throttles each room on its own", () => {
    const { notifier, sent } = setup();
    notifier.roomChanged("room-a");
    notifier.roomChanged("room-b");
    notifier.roomChanged("room-a");
    expect(sent).toEqual(["room-a", "room-b"]);
    vi.advanceTimersByTime(WINDOW_MS);
    expect(sent).toEqual(["room-a", "room-b", "room-a"]);
  });

  it("starts fresh after a quiet window", () => {
    const { notifier, sent } = setup();
    notifier.roomChanged("room-a");
    vi.advanceTimersByTime(WINDOW_MS * 2);
    notifier.roomChanged("room-a");
    expect(sent).toEqual(["room-a", "room-a"]);
  });

  it("reports a failed send without throwing and keeps working", async () => {
    const { notifier, sent, failures } = setup(async () => {
      throw new Error("network down");
    });
    expect(() => notifier.roomChanged("room-a")).not.toThrow();
    await vi.runAllTimersAsync();
    expect(failures).toEqual(["room-a"]);
    notifier.roomChanged("room-a");
    expect(sent).toEqual(["room-a", "room-a"]);
  });

  it("rejects a window that is not a positive number", () => {
    expect(() => createThrottledNotifier({ windowMs: 0, send: async () => {}, onError: () => {} })).toThrow();
  });
});
