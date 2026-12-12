import type { Player, PromptType } from "@/lib/game/types";
import type { VoteChoice } from "@/lib/game/voting";
import { deleteJson, patchJson, postJson } from "./api";

export const guestApi = {
  join: (code: string, name: string) => postJson<{ player: Player }>(`/api/rooms/${code}/players`, { name }),
  submitPrompt: (code: string, type: PromptType, text: string, authorId: string) =>
    postJson(`/api/rooms/${code}/prompts`, { type, text, authorId }),
  editPrompt: (code: string, promptId: string, authorId: string, text: string) =>
    patchJson(`/api/rooms/${code}/prompts/${promptId}`, { authorId, text }),
  removePrompt: (code: string, promptId: string, authorId: string) =>
    deleteJson(`/api/rooms/${code}/prompts/${promptId}`, { authorId }),
  vote: (roundId: string, voterId: string, choice: VoteChoice) =>
    postJson(`/api/rounds/${roundId}/votes`, { voterId, ...choice }),
  advance: (roundId: string) => postJson(`/api/rounds/${roundId}/advance`),
};
