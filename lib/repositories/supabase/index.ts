import "server-only";
import { serverSupabase } from "@/lib/supabase/server";
import type { Repositories } from "../ports";
import { createPlayerRepository } from "./playerRepository";
import { createPromptRepository } from "./promptRepository";
import { createRoomRepository } from "./roomRepository";
import { createRoundRepository } from "./roundRepository";
import { createVoteRepository } from "./voteRepository";

export function createSupabaseRepositories(): Repositories {
  const db = serverSupabase();
  return {
    rooms: createRoomRepository(db),
    players: createPlayerRepository(db),
    prompts: createPromptRepository(db),
    rounds: createRoundRepository(db),
    votes: createVoteRepository(db),
  };
}
