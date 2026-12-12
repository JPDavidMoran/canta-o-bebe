import { describe, expect, it } from "vitest";
import { isPlayerSession } from "@/lib/client/playerSession";

describe("isPlayerSession", () => {
  it("accepts a stored id with its token", () => {
    expect(isPlayerSession({ playerId: "p1", token: "abc" })).toBe(true);
  });

  it("rejects entries saved before tokens existed (a bare id) and junk", () => {
    expect(isPlayerSession("p1")).toBe(false);
    expect(isPlayerSession({ playerId: "p1" })).toBe(false);
    expect(isPlayerSession(null)).toBe(false);
    expect(isPlayerSession(undefined)).toBe(false);
  });
});
