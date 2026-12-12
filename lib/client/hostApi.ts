import type { ChallengeOutcome, Room, RouletteMode, SpinKind } from "@/lib/game/types";
import { getJson, postJson } from "./api";

export const hostApi = {
  session: () => getJson<{ authenticated: boolean }>("/api/host/session"),
  login: (username: string, password: string) => postJson("/api/host/login", { username, password }),
  logout: () => postJson("/api/host/logout"),
  createRoom: () => postJson<{ room: Room }>("/api/rooms"),
  spin: (code: string, kind: SpinKind) => postJson(`/api/rooms/${code}/spin`, { kind }),
  close: (roundId: string, outcome?: ChallengeOutcome) => postJson("/api/host/close", { roundId, outcome }),
  override: (roundId: string, outcome: ChallengeOutcome) => postJson("/api/host/override", { roundId, outcome }),
  changePrompt: (roundId: string) => postJson("/api/host/change-prompt", { roundId }),
  skip: (roundId: string) => postJson("/api/host/skip", { roundId }),
  reset: (code: string) => postJson("/api/host/reset", { code }),
  finish: (code: string) => postJson("/api/host/finish", { code }),
  kick: (code: string, playerId: string) => postJson("/api/host/kick", { code, playerId }),
  deletePrompt: (code: string, promptId: string) => postJson("/api/host/delete-prompt", { code, promptId }),
  settings: (code: string, settings: { roulette_mode?: RouletteMode; vote_seconds?: number }) =>
    postJson("/api/host/settings", { code, ...settings }),
};
