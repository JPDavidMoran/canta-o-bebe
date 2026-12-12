import type { Player, Prompt, PromptType, Room, Round, RoundStatus, StatDelta, Vote } from "@/lib/game/types";

export type RoomPatch = Partial<Pick<Room, "status" | "roulette_mode" | "cycle" | "vote_seconds" | "current_round_id">>;
export type PlayerPatch = Partial<Pick<Player, "active" | "picked_in_cycle">>;
export type NewPrompt = Pick<Prompt, "room_id" | "type" | "text" | "author_id">;
export type NewRound = Pick<Round, "room_id" | "type" | "prompt_id" | "target_player_id" | "status" | "reveal_at" | "closes_at">;
export type RoundPatch = Partial<Pick<Round, "status" | "result" | "prompt_id" | "reveal_at" | "closes_at">>;
export type NewVote = Pick<Vote, "round_id" | "room_id" | "voter_id" | "voted_player_id" | "passed">;

/** All `get*` methods throw NotFoundError instead of returning null. */
export interface RoomRepository {
  getByCode(code: string): Promise<Room>;
  getById(id: string): Promise<Room>;
  /** Throws ConflictError when the code is taken. */
  create(code: string): Promise<Room>;
  update(id: string, patch: RoomPatch): Promise<Room>;
  /** Compare-and-set on current_round_id; false when another request changed it first. */
  setCurrentRoundIfUnchanged(id: string, expected: string | null, next: string | null): Promise<boolean>;
  /** Bumps updated_at so Realtime listeners refetch (deletes are not filterable in Realtime). */
  touch(id: string): Promise<void>;
}

export interface PlayerRepository {
  listByRoom(roomId: string): Promise<Player[]>;
  getById(id: string): Promise<Player>;
  /** Throws ConflictError when the name is taken in the room. */
  create(roomId: string, name: string): Promise<Player>;
  update(id: string, patch: PlayerPatch): Promise<void>;
  resetPickedInCycle(roomId: string): Promise<void>;
  resetForNewGame(roomId: string): Promise<void>;
  applyDeltas(deltas: readonly StatDelta[]): Promise<void>;
}

export interface PromptRepository {
  listByRoom(roomId: string): Promise<Prompt[]>;
  getById(id: string): Promise<Prompt>;
  create(prompt: NewPrompt): Promise<Prompt>;
  createMany(prompts: readonly NewPrompt[]): Promise<void>;
  updateText(id: string, text: string): Promise<void>;
  markUsed(id: string): Promise<void>;
  resetUsed(roomId: string, type?: PromptType): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface RoundRepository {
  getById(id: string): Promise<Round>;
  create(round: NewRound): Promise<Round>;
  update(id: string, patch: RoundPatch): Promise<void>;
  /** Applies `patch` only if the round is still in one of `from`; false otherwise. */
  transition(id: string, from: readonly RoundStatus[], patch: RoundPatch): Promise<boolean>;
  remove(id: string): Promise<void>;
  removeByRoom(roomId: string): Promise<void>;
}

export interface VoteRepository {
  listByRound(roundId: string): Promise<Vote[]>;
  /** Throws ConflictError when the voter already voted in the round. */
  create(vote: NewVote): Promise<Vote>;
  removeByRound(roundId: string): Promise<void>;
}

export interface Repositories {
  rooms: RoomRepository;
  players: PlayerRepository;
  prompts: PromptRepository;
  rounds: RoundRepository;
  votes: VoteRepository;
}
