import type { PlayerPick } from "@/lib/game/pickPlayer";
import type { PromptPick } from "@/lib/game/pickPrompt";
import type { PromptType, Room } from "@/lib/game/types";
import type { Repositories } from "@/lib/repositories/ports";

/** Persists a prompt pick: restarts the pool if it ran out, then marks the chosen one used. */
export async function commitPromptPick(repos: Repositories, roomId: string, type: PromptType, pick: PromptPick) {
  if (pick.resetUsed) await repos.prompts.resetUsed(roomId, type);
  await repos.prompts.markUsed(pick.chosen.id);
}

/** Persists a player pick; only `sin_repetir` tracks who already came up in the cycle. */
export async function commitPlayerPick(repos: Repositories, room: Room, pick: PlayerPick) {
  if (room.roulette_mode !== "sin_repetir") return;
  if (pick.resetCycle) {
    await repos.players.resetPickedInCycle(room.id);
    await repos.rooms.update(room.id, { cycle: room.cycle + 1 });
  }
  await repos.players.update(pick.chosen.id, { picked_in_cycle: true });
}
