import type { Player, PromptType } from "@/lib/game/types";
import type { VoteChoice } from "@/lib/game/voting";
import { postJson } from "./api";

export const guestApi = {
  join: (code: string, name: string) => postJson<{ player: Player }>(`/api/rooms/${code}/players`, { name }),
  submitPrompt: (code: string, type: PromptType, text: string, authorId: string) =>
    postJson(`/api/rooms/${code}/prompts`, { type, text, authorId }),
  vote: (roundId: string, voterId: string, choice: VoteChoice) =>
    postJson(`/api/rounds/${roundId}/votes`, { voterId, ...choice }),
  advance: (roundId: string) => postJson(`/api/rounds/${roundId}/advance`),
};
