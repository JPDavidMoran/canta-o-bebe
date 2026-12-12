import type { Player, Prompt, Room, Round, Vote } from "@/lib/game/types";

const T0 = "2026-12-11T20:00:00.000Z";
const ROOM_ID = "room-1";

export function makeRoom(overrides: Partial<Room> = {}): Room {
  return {
    id: ROOM_ID, code: "KRAO", status: "lobby", roulette_mode: "sin_repetir", cycle: 1,
    vote_seconds: 30, current_round_id: null, created_at: T0, updated_at: T0, ...overrides,
  };
}

export function makePlayer(id: string, overrides: Partial<Player> = {}): Player {
  return {
    id, room_id: ROOM_ID, name: id, active: true, picked_in_cycle: false,
    songs: 0, shots: 0, challenges_done: 0, created_at: T0, ...overrides,
  };
}

export function makePrompt(id: string, overrides: Partial<Prompt> = {}): Prompt {
  return {
    id, room_id: ROOM_ID, type: "reto", text: `texto ${id}`, author_id: null,
    used: false, created_at: T0, ...overrides,
  };
}

export function makeRound(overrides: Partial<Round> = {}): Round {
  return {
    id: "round-1", room_id: ROOM_ID, type: "reto", prompt_id: "p1", target_player_id: "a",
    status: "revealed", result: null, reveal_at: T0, closes_at: "2026-12-11T20:00:30.000Z",
    created_at: T0, ...overrides,
  };
}

export function makeVote(voterId: string, overrides: Partial<Vote> = {}): Vote {
  return {
    id: `vote-${voterId}`, round_id: "round-1", room_id: ROOM_ID, voter_id: voterId,
    voted_player_id: null, passed: null, created_at: T0, ...overrides,
  };
}

/** Deterministic rng that returns the given values in order, then repeats the last one. */
export function sequenceRng(...values: number[]): () => number {
  let index = 0;
  return () => values[Math.min(index++, values.length - 1)] ?? 0;
}
