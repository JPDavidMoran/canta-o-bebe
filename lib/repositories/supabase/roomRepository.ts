import type { SupabaseClient } from "@supabase/supabase-js";
import type { Room } from "@/lib/game/types";
import type { RoomPatch, RoomRepository } from "../ports";
import { assertOk, rowOf, rowOrConflict, rowsOf } from "./result";

const nowIso = () => new Date().toISOString();

export function createRoomRepository(db: SupabaseClient): RoomRepository {
  const rooms = () => db.from("rooms");
  return {
    async getByCode(code) {
      const result = await rooms().select("*").eq("code", code).maybeSingle();
      return rowOf<Room>(result, "rooms.getByCode", `No existe la sala ${code}`);
    },
    async getById(id) {
      const result = await rooms().select("*").eq("id", id).maybeSingle();
      return rowOf<Room>(result, "rooms.getById", "La sala no existe");
    },
    async create(code) {
      const result = await rooms().insert({ code }).select("*").single();
      return rowOrConflict<Room>(result, "rooms.create", `El código ${code} ya existe`);
    },
    async update(id, patch: RoomPatch) {
      const result = await rooms().update({ ...patch, updated_at: nowIso() }).eq("id", id).select("*").single();
      return rowOf<Room>(result, "rooms.update", "La sala no existe");
    },
    async setCurrentRoundIfUnchanged(id, expected, next) {
      const base = rooms().update({ current_round_id: next, updated_at: nowIso() }).eq("id", id);
      const guarded = expected === null ? base.is("current_round_id", null) : base.eq("current_round_id", expected);
      return rowsOf<{ id: string }>(await guarded.select("id"), "rooms.setCurrentRound").length > 0;
    },
    async touch(id) {
      assertOk(await rooms().update({ updated_at: nowIso() }).eq("id", id), "rooms.touch");
    },
  };
}
