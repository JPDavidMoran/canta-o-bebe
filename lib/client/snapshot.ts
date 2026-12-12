"use client";

import type { Player, Prompt, Room, Round, Vote } from "@/lib/game/types";
import { browserSupabase } from "@/lib/supabase/client";

export interface RoomSnapshot {
  room: Room;
  players: Player[];
  prompts: Prompt[];
  round: Round | null;
  votes: Vote[];
}

export class RoomNotFoundError extends Error {
  constructor(code: string) {
    super(`No existe la sala ${code}`);
    this.name = "RoomNotFoundError";
  }
}

function ensure<T>(result: { data: unknown; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

async function loadRound(room: Room): Promise<{ round: Round | null; votes: Vote[] }> {
  if (!room.current_round_id) return { round: null, votes: [] };
  const db = browserSupabase();
  const [round, votes] = await Promise.all([
    db.from("rounds").select("*").eq("id", room.current_round_id).maybeSingle(),
    db.from("votes").select("*").eq("round_id", room.current_round_id),
  ]);
  return { round: ensure<Round | null>(round), votes: ensure<Vote[]>(votes) };
}

/** The whole state of a room in one read; small enough to refetch on every change. */
export async function loadRoomSnapshot(code: string): Promise<RoomSnapshot> {
  const db = browserSupabase();
  const room = ensure<Room | null>(await db.from("rooms").select("*").eq("code", code).maybeSingle());
  if (!room) throw new RoomNotFoundError(code);
  const [players, prompts, current] = await Promise.all([
    db.from("players").select("*").eq("room_id", room.id).order("created_at"),
    db.from("prompts").select("*").eq("room_id", room.id).order("created_at"),
    loadRound(room),
  ]);
  return { room, players: ensure<Player[]>(players), prompts: ensure<Prompt[]>(prompts), ...current };
}

export function currentPrompt(snapshot: RoomSnapshot): Prompt | null {
  return snapshot.prompts.find((prompt) => prompt.id === snapshot.round?.prompt_id) ?? null;
}
