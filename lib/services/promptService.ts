import { GameRuleError, NotFoundError } from "@/lib/errors";
import { assertCanManagePrompt } from "@/lib/game/promptRules";
import type { Prompt, PromptType, Room } from "@/lib/game/types";
import { logger } from "@/lib/logger";
import type { ServiceDeps } from "./deps";

export interface NewGuestPrompt {
  type: PromptType;
  text: string;
  authorId: string;
}

export function createPromptService({ repos, notifier }: ServiceDeps) {
  async function openRoom(code: string): Promise<Room> {
    const room = await repos.rooms.getByCode(code);
    if (room.status === "finished") throw new GameRuleError("El juego ya terminó");
    return room;
  }

  async function promptInRoom(room: Room, promptId: string): Promise<Prompt> {
    const prompt = await repos.prompts.getById(promptId);
    if (prompt.room_id !== room.id) throw new NotFoundError("La idea no es de esta sala");
    return prompt;
  }

  /** Loads the idea and checks the guest may change it (own idea, not used yet). */
  async function ownPrompt(code: string, promptId: string, playerId: string) {
    const room = await openRoom(code);
    const prompt = await promptInRoom(room, promptId);
    assertCanManagePrompt(prompt, await repos.players.getById(playerId));
    return { room, prompt };
  }

  return {
    async submit(code: string, input: NewGuestPrompt): Promise<Prompt> {
      const room = await openRoom(code);
      const author = await repos.players.getById(input.authorId);
      if (author.room_id !== room.id || !author.active) throw new GameRuleError("No puedes subir ideas a esta sala");
      const prompt = await repos.prompts.create({ room_id: room.id, type: input.type, text: input.text, author_id: author.id });
      notifier.roomChanged(room.id);
      logger.info("prompt submitted", { roomId: room.id, promptId: prompt.id, type: prompt.type });
      return prompt;
    },

    async editOwn(code: string, promptId: string, playerId: string, text: string): Promise<void> {
      const { room } = await ownPrompt(code, promptId, playerId);
      await repos.prompts.updateText(promptId, text);
      notifier.roomChanged(room.id);
      logger.info("prompt edited", { roomId: room.id, promptId, playerId });
    },

    async removeOwn(code: string, promptId: string, playerId: string): Promise<void> {
      const { room } = await ownPrompt(code, promptId, playerId);
      await repos.prompts.remove(promptId);
      await repos.rooms.touch(room.id);
      notifier.roomChanged(room.id);
      logger.info("prompt removed by author", { roomId: room.id, promptId, playerId });
    },

    /** Host moderation: any idea of the room, used or not. */
    async remove(code: string, promptId: string): Promise<void> {
      const room = await repos.rooms.getByCode(code);
      const prompt = await promptInRoom(room, promptId);
      await repos.prompts.remove(prompt.id);
      await repos.rooms.touch(room.id);
      notifier.roomChanged(room.id);
      logger.info("prompt removed", { roomId: room.id, promptId });
    },
  };
}

export type PromptService = ReturnType<typeof createPromptService>;
