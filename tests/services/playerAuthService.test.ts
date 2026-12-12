import { describe, expect, it } from "vitest";
import { UnauthorizedError } from "@/lib/errors";
import { createPlayerAuthService } from "@/lib/services/playerAuthService";

const auth = createPlayerAuthService({ secret: "s".repeat(32) });

describe("playerAuthService", () => {
  it("accepts the token it issued for that player", () => {
    expect(() => auth.assertPlayer("player-1", auth.issueToken("player-1"))).not.toThrow();
  });

  it("refuses someone acting as another player", () => {
    expect(() => auth.assertPlayer("player-2", auth.issueToken("player-1"))).toThrow(UnauthorizedError);
  });

  it("refuses a request without a token", () => {
    expect(() => auth.assertPlayer("player-1", undefined)).toThrow(UnauthorizedError);
  });
});
