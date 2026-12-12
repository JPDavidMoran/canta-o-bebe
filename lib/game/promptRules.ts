import { GameRuleError } from "@/lib/errors";
import type { Player, Prompt } from "./types";

/**
 * Guests may edit or delete only their own ideas, and only before they come up:
 * changing an idea that is on screen (or already played) would confuse the round.
 */
export function assertCanManagePrompt(prompt: Prompt, player: Player): void {
  if (!player.active || player.room_id !== prompt.room_id) throw new GameRuleError("No puedes cambiar ideas de esta sala");
  if (prompt.author_id !== player.id) throw new GameRuleError("Solo puedes cambiar tus propias ideas");
  if (prompt.used) throw new GameRuleError("Esa idea ya salió en el juego, ya no se puede cambiar");
}
