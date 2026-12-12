import type { SupabaseClient } from "@supabase/supabase-js";
import type { Round } from "@/lib/game/types";
import type { RoundRepository } from "../ports";
import { assertOk, rowOf, rowsOf } from "./result";

export function createRoundRepository(db: SupabaseClient): RoundRepository {
  const rounds = () => db.from("rounds");
  return {
    async getById(id) {
      const result = await rounds().select("*").eq("id", id).maybeSingle();
      return rowOf<Round>(result, "rounds.getById", "La ronda no existe");
    },
    async create(round) {
      const result = await rounds().insert(round).select("*").single();
      return rowOf<Round>(result, "rounds.create", "No se pudo crear la ronda");
    },
    async update(id, patch) {
      assertOk(await rounds().update(patch).eq("id", id), "rounds.update");
    },
    async transition(id, from, patch) {
      const result = await rounds().update(patch).eq("id", id).in("status", [...from]).select("id");
      return rowsOf<{ id: string }>(result, "rounds.transition").length > 0;
    },
    async remove(id) {
      assertOk(await rounds().delete().eq("id", id), "rounds.remove");
    },
    async removeByRoom(roomId) {
      assertOk(await rounds().delete().eq("room_id", roomId), "rounds.removeByRoom");
    },
  };
}
