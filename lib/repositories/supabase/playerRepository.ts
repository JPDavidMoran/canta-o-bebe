import type { SupabaseClient } from "@supabase/supabase-js";
import type { Player } from "@/lib/game/types";
import type { PlayerRepository } from "../ports";
import { assertOk, rowOf, rowOrConflict, rowsOf } from "./result";

export function createPlayerRepository(db: SupabaseClient): PlayerRepository {
  const players = () => db.from("players");
  return {
    async listByRoom(roomId) {
      const result = await players().select("*").eq("room_id", roomId).order("created_at");
      return rowsOf<Player>(result, "players.listByRoom");
    },
    async getById(id) {
      const result = await players().select("*").eq("id", id).maybeSingle();
      return rowOf<Player>(result, "players.getById", "El jugador no existe");
    },
    async create(roomId, name) {
      const result = await players().insert({ room_id: roomId, name }).select("*").single();
      return rowOrConflict<Player>(result, "players.create", `El nombre ${name} ya está en uso`);
    },
    async update(id, patch) {
      assertOk(await players().update(patch).eq("id", id), "players.update");
    },
    async resetPickedInCycle(roomId) {
      assertOk(await players().update({ picked_in_cycle: false }).eq("room_id", roomId), "players.resetPicked");
    },
    async resetForNewGame(roomId) {
      const reset = { picked_in_cycle: false, songs: 0, shots: 0, challenges_done: 0 };
      assertOk(await players().update(reset).eq("room_id", roomId), "players.resetForNewGame");
    },
    async applyDeltas(deltas) {
      for (const delta of deltas) {
        const result = await db.rpc("apply_player_stats", {
          p_player_id: delta.playerId,
          p_songs: delta.songs,
          p_shots: delta.shots,
          p_challenges_done: delta.challenges_done,
        });
        assertOk(result, "players.applyDeltas");
      }
    },
  };
}
