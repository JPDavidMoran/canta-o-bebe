import type { Player, PromptType } from "@/lib/game/types";
import type { VoteChoice } from "@/lib/game/voting";
import { PLAYER_TOKEN_HEADER } from "@/lib/http/playerHeaders";
import { deleteJson, patchJson, postJson } from "./api";
import type { PlayerSession } from "./playerSession";

const auth = (session: PlayerSession) => ({ [PLAYER_TOKEN_HEADER]: session.token });

export const guestApi = {
  join: (code: string, name: string) => postJson<{ player: Player; token: string }>(`/api/rooms/${code}/players`, { name }),
  submitPrompt: (code: string, type: PromptType, text: string, session: PlayerSession) =>
    postJson(`/api/rooms/${code}/prompts`, { type, text, authorId: session.playerId }, auth(session)),
  editPrompt: (code: string, promptId: string, session: PlayerSession, text: string) =>
    patchJson(`/api/rooms/${code}/prompts/${promptId}`, { authorId: session.playerId, text }, auth(session)),
  removePrompt: (code: string, promptId: string, session: PlayerSession) =>
    deleteJson(`/api/rooms/${code}/prompts/${promptId}`, { authorId: session.playerId }, auth(session)),
  vote: (roundId: string, session: PlayerSession, choice: VoteChoice) =>
    postJson(`/api/rounds/${roundId}/votes`, { voterId: session.playerId, ...choice }, auth(session)),
  advance: (roundId: string) => postJson(`/api/rounds/${roundId}/advance`),
};
