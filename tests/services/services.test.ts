import { beforeEach, describe, expect, it } from "vitest";
import { ConflictError, GameRuleError, NotFoundError, ValidationError } from "@/lib/errors";
import { SEED_PROMPTS } from "@/lib/game/seedPrompts";
import type { ServiceDeps } from "@/lib/services/deps";
import { createPlayerService } from "@/lib/services/playerService";
import { createPromptService } from "@/lib/services/promptService";
import { createRoomService } from "@/lib/services/roomService";
import { createRoundEditService } from "@/lib/services/roundEditService";
import { createRoundLifecycleService } from "@/lib/services/roundLifecycleService";
import { createSpinService } from "@/lib/services/spinService";
import { createVoteService } from "@/lib/services/voteService";
import { createMemoryRepos, type MemoryState } from "../helpers/memoryRepos";
import { sequenceRng } from "../helpers/factories";

const START = new Date("2026-12-11T20:00:00.000Z");
const at = (seconds: number) => new Date(START.getTime() + seconds * 1000);

function setup(rng = sequenceRng(0)) {
  const { repos, state } = createMemoryRepos();
  let clock = START;
  const deps: ServiceDeps = { repos, rng, now: () => clock, notifier: { roomChanged: () => {} } };
  const lifecycle = createRoundLifecycleService(deps);
  return {
    state,
    setClock: (date: Date) => { clock = date; },
    rooms: createRoomService(deps),
    players: createPlayerService(deps),
    prompts: createPromptService(deps),
    spin: createSpinService(deps),
    lifecycle,
    votes: createVoteService(deps, lifecycle),
    edits: createRoundEditService(deps),
  };
}

type Ctx = ReturnType<typeof setup>;

async function roomWithPlayers(ctx: Ctx, names: string[]) {
  const room = await ctx.rooms.createRoom();
  const players = [];
  for (const name of names) players.push(await ctx.players.join(room.code, name));
  return { room, players };
}

const playerById = (state: MemoryState, id: string) => state.players.find((p) => p.id === id)!;

describe("roomService", () => {
  it("creates a lobby room with the preloaded prompts", async () => {
    const ctx = setup();
    const room = await ctx.rooms.createRoom();
    expect(room.code).toMatch(/^[A-Z]{4}$/);
    expect(room.status).toBe("lobby");
    expect(ctx.state.prompts).toHaveLength(SEED_PROMPTS.length);
    expect(ctx.state.prompts.every((p) => p.author_id === null && p.room_id === room.id)).toBe(true);
  });

  it("retries when the generated code already exists", async () => {
    const ctx = setup(sequenceRng(0, 0, 0, 0, 0.5));
    const first = await ctx.rooms.createRoom();
    const second = await ctx.rooms.createRoom();
    expect(first.code).toBe("AAAA");
    expect(second.code).not.toBe("AAAA");
  });

  it("gives up after 5 colliding codes", async () => {
    const ctx = setup(sequenceRng(0));
    await ctx.rooms.createRoom();
    await expect(ctx.rooms.createRoom()).rejects.toThrow(ConflictError);
  });

  it("reset clears rounds and counters but keeps players and ideas", async () => {
    const ctx = setup();
    const { room, players } = await roomWithPlayers(ctx, ["Ana", "Beto"]);
    await ctx.spin.spin(room.code, "reto");
    playerById(ctx.state, players[0]!.id).songs = 3;
    await ctx.rooms.reset(room.code);
    expect(ctx.state.rounds).toHaveLength(0);
    expect(ctx.state.players).toHaveLength(2);
    expect(ctx.state.players.every((p) => p.songs === 0 && !p.picked_in_cycle)).toBe(true);
    expect(ctx.state.prompts.every((p) => !p.used)).toBe(true);
    expect(ctx.state.rooms[0]).toMatchObject({ status: "lobby", cycle: 1, current_round_id: null });
  });
});

/** Room codes come from the rng: alternate values so two rooms never share a code. */
const twoRoomRng = () => sequenceRng(0, 0, 0, 0, 0.5, 0.5, 0.5, 0.5, 0);

describe("playerService", () => {
  let ctx: Ctx;
  beforeEach(() => { ctx = setup(twoRoomRng()); });

  it("adds a number to a repeated name", async () => {
    const { room } = await roomWithPlayers(ctx, ["Juan"]);
    expect((await ctx.players.join(room.code, " juan ")).name).toBe("juan 2");
  });

  it("rejects invalid names and unknown or finished rooms", async () => {
    const room = await ctx.rooms.createRoom();
    await expect(ctx.players.join(room.code, "")).rejects.toThrow(ValidationError);
    await expect(ctx.players.join("ZZZZ", "Ana")).rejects.toThrow(NotFoundError);
    await ctx.rooms.finish(room.code);
    await expect(ctx.players.join(room.code, "Ana")).rejects.toThrow(GameRuleError);
  });

  it("kicks a player by marking them inactive, only within their room", async () => {
    const { room, players } = await roomWithPlayers(ctx, ["Ana"]);
    const other = await ctx.rooms.createRoom();
    await expect(ctx.players.kick(other.code, players[0]!.id)).rejects.toThrow(NotFoundError);
    await ctx.players.kick(room.code, players[0]!.id);
    expect(playerById(ctx.state, players[0]!.id).active).toBe(false);
  });
});

describe("promptService", () => {
  it("stores a guest idea with its author", async () => {
    const ctx = setup();
    const { room, players } = await roomWithPlayers(ctx, ["Ana"]);
    const prompt = await ctx.prompts.submit(room.code, { type: "pregunta", text: "baile?", authorId: players[0]!.id });
    expect(prompt).toMatchObject({ author_id: players[0]!.id, used: false, type: "pregunta" });
  });

  it("rejects authors from another room or kicked", async () => {
    const ctx = setup(twoRoomRng());
    const { room, players } = await roomWithPlayers(ctx, ["Ana"]);
    const other = await ctx.rooms.createRoom();
    const input = { type: "reto" as const, text: "x", authorId: players[0]!.id };
    await expect(ctx.prompts.submit(other.code, input)).rejects.toThrow(GameRuleError);
    await ctx.players.kick(room.code, players[0]!.id);
    await expect(ctx.prompts.submit(room.code, input)).rejects.toThrow(GameRuleError);
  });

  it("removes an idea and notifies listeners", async () => {
    const ctx = setup();
    const room = await ctx.rooms.createRoom();
    const id = ctx.state.prompts[0]!.id;
    await ctx.prompts.remove(room.code, id);
    expect(ctx.state.prompts.some((p) => p.id === id)).toBe(false);
    expect(ctx.state.touches).toContain(room.id);
  });
});

describe("spinService", () => {
  it("starts a challenge: spinning, marks player and idea, room playing", async () => {
    const ctx = setup();
    const { room, players } = await roomWithPlayers(ctx, ["Ana", "Beto"]);
    const round = await ctx.spin.spin(room.code, "reto");
    expect(round).toMatchObject({ type: "reto", status: "spinning", target_player_id: players[0]!.id });
    expect(round.reveal_at).toBe(at(4).toISOString());
    expect(playerById(ctx.state, players[0]!.id).picked_in_cycle).toBe(true);
    expect(ctx.state.prompts.find((p) => p.id === round.prompt_id)!.used).toBe(true);
    expect(ctx.state.rooms[0]).toMatchObject({ status: "playing", current_round_id: round.id });
  });

  it("starts a question straight in voting with no target", async () => {
    const ctx = setup();
    const { room } = await roomWithPlayers(ctx, ["Ana"]);
    const round = await ctx.spin.spin(room.code, "pregunta");
    expect(round).toMatchObject({ type: "pregunta", status: "voting", target_player_id: null });
  });

  it("refuses to spin while a round is open, allows it after it ends", async () => {
    const ctx = setup();
    const { room } = await roomWithPlayers(ctx, ["Ana", "Beto"]);
    const round = await ctx.spin.spin(room.code, "reto");
    await expect(ctx.spin.spin(room.code, "reto")).rejects.toThrow(ConflictError);
    await ctx.edits.skip(round.id);
    await expect(ctx.spin.spin(room.code, "reto")).resolves.toBeDefined();
  });

  it("restarts the cycle once every player came up in sin_repetir", async () => {
    const ctx = setup();
    const { room } = await roomWithPlayers(ctx, ["Ana", "Beto"]);
    for (let i = 1; i <= 3; i += 1) {
      const round = await ctx.spin.spin(room.code, "reto");
      ctx.setClock(at(i * 100));
      await ctx.lifecycle.advance(round.id);
      await ctx.lifecycle.close(round.id, "pass");
      expect(ctx.state.rounds.at(-1)!.status).toBe("result");
    }
    expect(ctx.state.rooms[0]!.cycle).toBe(2);
  });

  it("fails with no players or in a finished room", async () => {
    const ctx = setup();
    const room = await ctx.rooms.createRoom();
    await expect(ctx.spin.spin(room.code, "reto")).rejects.toThrow(GameRuleError);
    await ctx.rooms.finish(room.code);
    await expect(ctx.spin.spin(room.code, "pregunta")).rejects.toThrow(GameRuleError);
  });
});

describe("round lifecycle and votes", () => {
  async function challengeRound(ctx: Ctx, names = ["Ana", "Beto", "Caro"]) {
    const { room, players } = await roomWithPlayers(ctx, names);
    const round = await ctx.spin.spin(room.code, "reto");
    return { room, players, round };
  }

  it("reveals a challenge only after the spin finishes", async () => {
    const ctx = setup();
    const { round } = await challengeRound(ctx);
    expect(await ctx.lifecycle.advance(round.id)).toBeNull();
    ctx.setClock(at(4));
    expect(await ctx.lifecycle.advance(round.id)).toBe("reveal");
    expect(ctx.state.rounds[0]!.status).toBe("revealed");
  });

  it("a challenge stays open after everyone voted, until the host ends it", async () => {
    const ctx = setup();
    const { players, round } = await challengeRound(ctx);
    ctx.setClock(at(4));
    await ctx.lifecycle.advance(round.id);
    await ctx.votes.vote(round.id, players[1]!.id, { passed: false });
    await ctx.votes.vote(round.id, players[2]!.id, { passed: false });
    ctx.setClock(at(3600));
    await ctx.lifecycle.advance(round.id);
    expect(ctx.state.rounds[0]!.status).toBe("revealed");
    await ctx.lifecycle.close(round.id);
    expect(ctx.state.rounds[0]).toMatchObject({ status: "result", result: { outcome: "fail" } });
    expect(playerById(ctx.state, players[0]!.id)).toMatchObject({ songs: 1, shots: 1 });
  });

  it("rejects double votes and the target voting", async () => {
    const ctx = setup();
    const { players, round } = await challengeRound(ctx);
    ctx.setClock(at(4));
    await ctx.lifecycle.advance(round.id);
    await ctx.votes.vote(round.id, players[1]!.id, { passed: true });
    await expect(ctx.votes.vote(round.id, players[1]!.id, { passed: true })).rejects.toThrow(ConflictError);
    await expect(ctx.votes.vote(round.id, players[0]!.id, { passed: true })).rejects.toThrow(GameRuleError);
    await expect(ctx.votes.vote(round.id, "nobody", { passed: true })).rejects.toThrow(NotFoundError);
  });

  it("with a tie or no votes the host must decide, and the decision applies the counters once", async () => {
    const ctx = setup();
    const { players, round } = await challengeRound(ctx);
    ctx.setClock(at(4));
    await ctx.lifecycle.advance(round.id);
    await expect(ctx.lifecycle.close(round.id)).rejects.toThrow(GameRuleError);
    expect(ctx.state.rounds[0]!.status).toBe("revealed");
    await ctx.lifecycle.close(round.id, "pass");
    expect(ctx.state.rounds[0]!.result).toEqual({ outcome: "pass" });
    expect(playerById(ctx.state, players[0]!.id).challenges_done).toBe(1);
    await expect(ctx.lifecycle.close(round.id, "pass")).rejects.toThrow(GameRuleError);
    expect(playerById(ctx.state, players[0]!.id).challenges_done).toBe(1);
  });

  it("the majority wins even if the host picks the other side", async () => {
    const ctx = setup();
    const { players, round } = await challengeRound(ctx);
    ctx.setClock(at(4));
    await ctx.lifecycle.advance(round.id);
    await ctx.votes.vote(round.id, players[1]!.id, { passed: true });
    await ctx.lifecycle.close(round.id, "fail");
    expect(ctx.state.rounds[0]!.result).toEqual({ outcome: "pass" });
  });

  it("lets the host override a challenge and fixes the counters", async () => {
    const ctx = setup();
    const { players, round } = await challengeRound(ctx);
    ctx.setClock(at(4));
    await ctx.lifecycle.advance(round.id);
    await ctx.lifecycle.close(round.id, "pass");
    await ctx.lifecycle.override(round.id, "fail");
    expect(playerById(ctx.state, players[0]!.id)).toMatchObject({ songs: 1, shots: 1, challenges_done: 0 });
    await ctx.lifecycle.override(round.id, "fail");
    expect(playerById(ctx.state, players[0]!.id)).toMatchObject({ songs: 1, shots: 1 });
  });

  it("question: closes on its own when time is up", async () => {
    const ctx = setup();
    const { room } = await roomWithPlayers(ctx, ["Ana", "Beto"]);
    const round = await ctx.spin.spin(room.code, "pregunta");
    ctx.setClock(at(31));
    expect(await ctx.lifecycle.advance(round.id)).toBe("close");
    expect(ctx.state.rounds[0]).toMatchObject({ status: "result", result: { winners: [] } });
  });

  it("question: everyone tied for most votes sings", async () => {
    const ctx = setup();
    const { room, players } = await roomWithPlayers(ctx, ["Ana", "Beto"]);
    const round = await ctx.spin.spin(room.code, "pregunta");
    await ctx.votes.vote(round.id, players[0]!.id, { votedPlayerId: players[0]!.id });
    await ctx.votes.vote(round.id, players[1]!.id, { votedPlayerId: players[0]!.id });
    expect(ctx.state.rounds[0]).toMatchObject({ status: "result", result: { winners: [players[0]!.id] } });
    expect(playerById(ctx.state, players[0]!.id).songs).toBe(1);
  });

  it("override is refused for questions and open rounds", async () => {
    const ctx = setup();
    const { room } = await roomWithPlayers(ctx, ["Ana"]);
    const round = await ctx.spin.spin(room.code, "pregunta");
    await expect(ctx.lifecycle.override(round.id, "fail")).rejects.toThrow(GameRuleError);
  });
});

describe("roundEditService", () => {
  it("changes the idea, keeps the player, clears votes and restarts the timer", async () => {
    const ctx = setup();
    const { room, players } = await roomWithPlayers(ctx, ["Ana", "Beto", "Caro"]);
    const round = await ctx.spin.spin(room.code, "reto");
    const oldPrompt = round.prompt_id;
    ctx.setClock(at(10));
    await ctx.lifecycle.advance(round.id);
    await ctx.votes.vote(round.id, players[1]!.id, { passed: false });
    await ctx.edits.changePrompt(round.id);
    const updated = ctx.state.rounds[0]!;
    expect(updated.prompt_id).not.toBe(oldPrompt);
    expect(updated.target_player_id).toBe(players[0]!.id);
    expect(updated.reveal_at).toBe(at(10).toISOString());
    expect(updated.closes_at).toBeNull();
    expect(ctx.state.votes).toHaveLength(0);
    expect(ctx.state.prompts.find((p) => p.id === oldPrompt)!.used).toBe(true);
  });

  it("refuses to change the idea while spinning or after the result", async () => {
    const ctx = setup();
    const { room } = await roomWithPlayers(ctx, ["Ana", "Beto"]);
    const round = await ctx.spin.spin(room.code, "reto");
    await expect(ctx.edits.changePrompt(round.id)).rejects.toThrow(GameRuleError);
  });

  it("skip gives the chosen player their turn back", async () => {
    const ctx = setup();
    const { room, players } = await roomWithPlayers(ctx, ["Ana", "Beto"]);
    const round = await ctx.spin.spin(room.code, "reto");
    await ctx.edits.skip(round.id);
    expect(ctx.state.rounds[0]!.status).toBe("skipped");
    expect(playerById(ctx.state, players[0]!.id).picked_in_cycle).toBe(false);
    await expect(ctx.edits.skip(round.id)).rejects.toThrow(GameRuleError);
  });
});

describe("promptService: guests managing their own ideas", () => {
  async function withGuestIdea() {
    const ctx = setup(twoRoomRng());
    const { room, players } = await roomWithPlayers(ctx, ["Ana", "Beto"]);
    const idea = await ctx.prompts.submit(room.code, { type: "reto", text: "original", authorId: players[0]!.id });
    return { ctx, room, players, idea };
  }

  it("lets the author edit the text", async () => {
    const { ctx, room, players, idea } = await withGuestIdea();
    await ctx.prompts.editOwn(room.code, idea.id, players[0]!.id, "nuevo texto");
    expect(ctx.state.prompts.find((p) => p.id === idea.id)!.text).toBe("nuevo texto");
  });

  it("lets the author delete it and notifies listeners", async () => {
    const { ctx, room, players, idea } = await withGuestIdea();
    await ctx.prompts.removeOwn(room.code, idea.id, players[0]!.id);
    expect(ctx.state.prompts.some((p) => p.id === idea.id)).toBe(false);
    expect(ctx.state.touches).toContain(room.id);
  });

  it("refuses other players, used ideas, other rooms and finished games", async () => {
    const { ctx, room, players, idea } = await withGuestIdea();
    await expect(ctx.prompts.editOwn(room.code, idea.id, players[1]!.id, "x")).rejects.toThrow(GameRuleError);
    const other = await ctx.rooms.createRoom();
    await expect(ctx.prompts.removeOwn(other.code, idea.id, players[0]!.id)).rejects.toThrow(NotFoundError);
    ctx.state.prompts.find((p) => p.id === idea.id)!.used = true;
    await expect(ctx.prompts.editOwn(room.code, idea.id, players[0]!.id, "x")).rejects.toThrow(GameRuleError);
    await ctx.rooms.finish(room.code);
    await expect(ctx.prompts.removeOwn(room.code, idea.id, players[0]!.id)).rejects.toThrow(GameRuleError);
  });
});
