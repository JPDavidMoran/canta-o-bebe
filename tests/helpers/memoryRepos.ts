import { ConflictError, NotFoundError } from "@/lib/errors";
import type { Player, Prompt, Room, Round, Vote } from "@/lib/game/types";
import type { Repositories } from "@/lib/repositories/ports";

const T0 = "2026-12-11T20:00:00.000Z";

export interface MemoryState {
  rooms: Room[];
  players: Player[];
  prompts: Prompt[];
  rounds: Round[];
  votes: Vote[];
  touches: string[];
}

function found<T>(item: T | undefined, message: string): T {
  if (!item) throw new NotFoundError(message);
  return item;
}

/** In-memory Repositories with the same contracts (NotFound, Conflict, compare-and-set). */
export function createMemoryRepos(seed: Partial<MemoryState> = {}) {
  const state: MemoryState = {
    rooms: [], players: [], prompts: [], rounds: [], votes: [], touches: [], ...seed,
  };
  let nextId = 1;
  const id = (prefix: string) => `${prefix}-${nextId++}`;

  const repos: Repositories = {
    rooms: {
      async getByCode(code) { return found(state.rooms.find((r) => r.code === code), `No existe la sala ${code}`); },
      async getById(roomId) { return found(state.rooms.find((r) => r.id === roomId), "La sala no existe"); },
      async create(code) {
        if (state.rooms.some((r) => r.code === code)) throw new ConflictError("dup");
        const room: Room = {
          id: id("room"), code, status: "lobby", roulette_mode: "sin_repetir", cycle: 1, vote_seconds: 30,
          current_round_id: null, created_at: T0, updated_at: T0,
        };
        state.rooms.push(room);
        return room;
      },
      async update(roomId, patch) {
        const room = found(state.rooms.find((r) => r.id === roomId), "La sala no existe");
        Object.assign(room, patch);
        return room;
      },
      async setCurrentRoundIfUnchanged(roomId, expected, next) {
        const room = found(state.rooms.find((r) => r.id === roomId), "La sala no existe");
        if (room.current_round_id !== expected) return false;
        room.current_round_id = next;
        return true;
      },
      async touch(roomId) { state.touches.push(roomId); },
    },
    players: {
      async listByRoom(roomId) { return state.players.filter((p) => p.room_id === roomId); },
      async getById(playerId) { return found(state.players.find((p) => p.id === playerId), "El jugador no existe"); },
      async create(roomId, name) {
        if (state.players.some((p) => p.room_id === roomId && p.name === name)) throw new ConflictError("dup");
        const player: Player = {
          id: id("player"), room_id: roomId, name, active: true, picked_in_cycle: false,
          songs: 0, shots: 0, challenges_done: 0, created_at: T0,
        };
        state.players.push(player);
        return player;
      },
      async update(playerId, patch) { Object.assign(found(state.players.find((p) => p.id === playerId), "x"), patch); },
      async resetPickedInCycle(roomId) {
        state.players.filter((p) => p.room_id === roomId).forEach((p) => { p.picked_in_cycle = false; });
      },
      async resetForNewGame(roomId) {
        state.players.filter((p) => p.room_id === roomId).forEach((p) => {
          Object.assign(p, { picked_in_cycle: false, songs: 0, shots: 0, challenges_done: 0 });
        });
      },
      async applyDeltas(deltas) {
        for (const d of deltas) {
          const p = found(state.players.find((pl) => pl.id === d.playerId), "x");
          p.songs = Math.max(0, p.songs + d.songs);
          p.shots = Math.max(0, p.shots + d.shots);
          p.challenges_done = Math.max(0, p.challenges_done + d.challenges_done);
        }
      },
    },
    prompts: {
      async listByRoom(roomId) { return state.prompts.filter((p) => p.room_id === roomId); },
      async getById(promptId) { return found(state.prompts.find((p) => p.id === promptId), "La idea no existe"); },
      async create(input) {
        const prompt: Prompt = { id: id("prompt"), used: false, created_at: T0, ...input };
        state.prompts.push(prompt);
        return prompt;
      },
      async createMany(rows) {
        rows.forEach((input) => state.prompts.push({ id: id("prompt"), used: false, created_at: T0, ...input }));
      },
      async updateText(promptId, text) { found(state.prompts.find((p) => p.id === promptId), "x").text = text; },
      async markUsed(promptId) { found(state.prompts.find((p) => p.id === promptId), "x").used = true; },
      async resetUsed(roomId, type) {
        state.prompts.filter((p) => p.room_id === roomId && (!type || p.type === type)).forEach((p) => { p.used = false; });
      },
      async remove(promptId) { state.prompts = state.prompts.filter((p) => p.id !== promptId); },
    },
    rounds: {
      async getById(roundId) { return found(state.rounds.find((r) => r.id === roundId), "La ronda no existe"); },
      async create(input) {
        const round: Round = { id: id("round"), result: null, created_at: T0, ...input };
        state.rounds.push(round);
        return round;
      },
      async update(roundId, patch) { Object.assign(found(state.rounds.find((r) => r.id === roundId), "x"), patch); },
      async transition(roundId, from, patch) {
        const round = state.rounds.find((r) => r.id === roundId);
        if (!round || !from.includes(round.status)) return false;
        Object.assign(round, patch);
        return true;
      },
      async remove(roundId) { state.rounds = state.rounds.filter((r) => r.id !== roundId); },
      async removeByRoom(roomId) {
        const ids = new Set(state.rounds.filter((r) => r.room_id === roomId).map((r) => r.id));
        state.rounds = state.rounds.filter((r) => !ids.has(r.id));
        state.votes = state.votes.filter((v) => !ids.has(v.round_id));
      },
    },
    votes: {
      async listByRound(roundId) { return state.votes.filter((v) => v.round_id === roundId); },
      async create(input) {
        if (state.votes.some((v) => v.round_id === input.round_id && v.voter_id === input.voter_id)) {
          throw new ConflictError("Ya votaste en esta ronda");
        }
        const vote: Vote = { id: id("vote"), created_at: T0, ...input };
        state.votes.push(vote);
        return vote;
      },
      async removeByRound(roundId) { state.votes = state.votes.filter((v) => v.round_id !== roundId); },
    },
  };

  return { repos, state };
}
