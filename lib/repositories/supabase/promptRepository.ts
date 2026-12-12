import type { SupabaseClient } from "@supabase/supabase-js";
import type { Prompt } from "@/lib/game/types";
import type { PromptRepository } from "../ports";
import { assertOk, rowOf, rowsOf } from "./result";

export function createPromptRepository(db: SupabaseClient): PromptRepository {
  const prompts = () => db.from("prompts");
  return {
    async listByRoom(roomId) {
      const result = await prompts().select("*").eq("room_id", roomId).order("created_at");
      return rowsOf<Prompt>(result, "prompts.listByRoom");
    },
    async getById(id) {
      const result = await prompts().select("*").eq("id", id).maybeSingle();
      return rowOf<Prompt>(result, "prompts.getById", "La idea no existe");
    },
    async create(prompt) {
      const result = await prompts().insert(prompt).select("*").single();
      return rowOf<Prompt>(result, "prompts.create", "No se pudo guardar la idea");
    },
    async createMany(rows) {
      assertOk(await prompts().insert([...rows]), "prompts.createMany");
    },
    async updateText(id, text) {
      assertOk(await prompts().update({ text }).eq("id", id), "prompts.updateText");
    },
    async markUsed(id) {
      assertOk(await prompts().update({ used: true }).eq("id", id), "prompts.markUsed");
    },
    async resetUsed(roomId, type) {
      const base = prompts().update({ used: false }).eq("room_id", roomId);
      assertOk(await (type ? base.eq("type", type) : base), "prompts.resetUsed");
    },
    async remove(id) {
      assertOk(await prompts().delete().eq("id", id), "prompts.remove");
    },
  };
}
