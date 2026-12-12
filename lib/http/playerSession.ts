import "server-only";
import type { NextRequest } from "next/server";
import { services } from "@/lib/services";
import { PLAYER_TOKEN_HEADER } from "./playerHeaders";

/** Fails with 401 unless the request carries the token issued to `playerId` on joining. */
export function requirePlayer(request: NextRequest, playerId: string): void {
  services().playerAuth.assertPlayer(playerId, request.headers.get(PLAYER_TOKEN_HEADER) ?? undefined);
}
