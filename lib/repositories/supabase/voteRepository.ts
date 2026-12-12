import type { SupabaseClient } from "@supabase/supabase-js";
import type { Vote } from "@/lib/game/types";
import type { VoteRepository } from "../ports";
import { assertOk, rowOrConflict, rowsOf } from "./result";

export function createVoteRepository(db: SupabaseClient): VoteRepository {
  const votes = () => db.from("votes");
  return {
    async listByRound(roundId) {
      return rowsOf<Vote>(await votes().select("*").eq("round_id", roundId), "votes.listByRound");
    },
    async create(vote) {
      const result = await votes().insert(vote).select("*").single();
      return rowOrConflict<Vote>(result, "votes.create", "Ya votaste en esta ronda");
    },
    async removeByRound(roundId) {
      assertOk(await votes().delete().eq("round_id", roundId), "votes.removeByRound");
    },
  };
}
