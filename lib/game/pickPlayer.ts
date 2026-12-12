import { GameRuleError } from "@/lib/errors";
import { pickRandom } from "./random";
import type { Player, RouletteMode, Rng } from "./types";

export interface PlayerPick {
  chosen: Player;
  /** True when every active player had already been picked and the cycle starts over. */
  resetCycle: boolean;
}

export function pickPlayer(players: readonly Player[], mode: RouletteMode, rng: Rng): PlayerPick {
  const active = players.filter((player) => player.active);
  if (active.length === 0) throw new GameRuleError("No hay jugadores activos en la sala");
  if (mode === "con_repetir") return { chosen: pickRandom(active, rng), resetCycle: false };

  const notPicked = active.filter((player) => !player.picked_in_cycle);
  const resetCycle = notPicked.length === 0;
  const pool = resetCycle ? active : notPicked;
  return { chosen: pickRandom(pool, rng), resetCycle };
}
