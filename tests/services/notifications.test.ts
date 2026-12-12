import { describe, expect, it } from "vitest";
import { SPIN_DURATION_MS } from "@/lib/game/constants";
import type { ServiceDeps } from "@/lib/services/deps";
import { createPlayerService } from "@/lib/services/playerService";
import { createPromptService } from "@/lib/services/promptService";
import { createRoomService } from "@/lib/services/roomService";
import { createRoundEditService } from "@/lib/services/roundEditService";
import { createRoundLifecycleService } from "@/lib/services/roundLifecycleService";
import { createSpinService } from "@/lib/services/spinService";
import { createVoteService } from "@/lib/services/voteService";
import { createMemoryRepos } from "../helpers/memoryRepos";
import { sequenceRng } from "../helpers/factories";

const START = new Date("2026-12-11T20:00:00.000Z");

async function setup() {
  const { repos } = createMemoryRepos();
  const notified: string[] = [];
  let clock = START;
  const deps: ServiceDeps = { repos, rng: sequenceRng(0), now: () => clock, notifier: { roomChanged: (id) => notified.push(id) } };
  const lifecycle = createRoundLifecycleService(deps);
  const ctx = {
    rooms: createRoomService(deps),
    players: createPlayerService(deps),
    prompts: createPromptService(deps),
    spin: createSpinService(deps),
    lifecycle,
    votes: createVoteService(deps, lifecycle),
    edits: createRoundEditService(deps),
  };
  const room = await ctx.rooms.createRoom();
  const guests = [];
  for (const name of ["Ana", "Beto", "Caro"]) guests.push(await ctx.players.join(room.code, name));
  /** Runs an action and returns the rooms it notified, ignoring the setup's notices. */
  const noticesOf = async (action: () => Promise<unknown>) => {
    notified.length = 0;
    await action();
    return [...notified];
  };
  const afterSpin = () => { clock = new Date(START.getTime() + SPIN_DURATION_MS); };
  return { ...ctx, room, guests, noticesOf, afterSpin };
}

describe("services notify the room after every change", () => {
  it("room settings, finish and reset", async () => {
    const ctx = await setup();
    expect(await ctx.noticesOf(() => ctx.rooms.updateSettings(ctx.room.code, { vote_seconds: 20 }))).toEqual([ctx.room.id]);
    expect(await ctx.noticesOf(() => ctx.rooms.reset(ctx.room.code))).toEqual([ctx.room.id]);
    expect(await ctx.noticesOf(() => ctx.rooms.finish(ctx.room.code))).toEqual([ctx.room.id]);
  });

  it("players joining and being kicked", async () => {
    const ctx = await setup();
    expect(await ctx.noticesOf(() => ctx.players.join(ctx.room.code, "Dani"))).toEqual([ctx.room.id]);
    expect(await ctx.noticesOf(() => ctx.players.kick(ctx.room.code, ctx.guests[0]!.id))).toEqual([ctx.room.id]);
  });

  it("ideas being submitted, edited and removed", async () => {
    const ctx = await setup();
    const authorId = ctx.guests[0]!.id;
    let ideaId = "";
    const submitted = await ctx.noticesOf(async () => {
      ideaId = (await ctx.prompts.submit(ctx.room.code, { type: "reto", text: "baila", authorId })).id;
    });
    expect(submitted).toEqual([ctx.room.id]);
    expect(await ctx.noticesOf(() => ctx.prompts.editOwn(ctx.room.code, ideaId, authorId, "canta"))).toEqual([ctx.room.id]);
    expect(await ctx.noticesOf(() => ctx.prompts.removeOwn(ctx.room.code, ideaId, authorId))).toEqual([ctx.room.id]);
    const other = await ctx.prompts.submit(ctx.room.code, { type: "reto", text: "salta", authorId });
    expect(await ctx.noticesOf(() => ctx.prompts.remove(ctx.room.code, other.id))).toEqual([ctx.room.id]);
  });

  it("a spin, its reveal, votes, closing and override", async () => {
    const ctx = await setup();
    let roundId = "";
    expect(await ctx.noticesOf(async () => { roundId = (await ctx.spin.spin(ctx.room.code, "reto")).id; })).toEqual([ctx.room.id]);
    ctx.afterSpin();
    expect(await ctx.noticesOf(() => ctx.lifecycle.advance(roundId))).toEqual([ctx.room.id]);
    const voters = ctx.guests.filter((player) => player.id !== ctx.guests[0]!.id);
    expect(await ctx.noticesOf(() => ctx.votes.vote(roundId, voters[0]!.id, { passed: true }))).toContain(ctx.room.id);
    expect(await ctx.noticesOf(() => ctx.lifecycle.close(roundId))).toEqual([ctx.room.id]);
    expect(await ctx.noticesOf(() => ctx.lifecycle.override(roundId, "fail"))).toEqual([ctx.room.id]);
  });

  it("an advance that changes nothing stays quiet", async () => {
    const ctx = await setup();
    const round = await ctx.spin.spin(ctx.room.code, "reto");
    expect(await ctx.noticesOf(() => ctx.lifecycle.advance(round.id))).toEqual([]);
  });

  it("host edits: changing the idea and skipping", async () => {
    const ctx = await setup();
    const round = await ctx.spin.spin(ctx.room.code, "pregunta");
    expect(await ctx.noticesOf(() => ctx.edits.changePrompt(round.id))).toEqual([ctx.room.id]);
    expect(await ctx.noticesOf(() => ctx.edits.skip(round.id))).toEqual([ctx.room.id]);
  });

  it("a failed action does not notify", async () => {
    const ctx = await setup();
    const notices = await ctx.noticesOf(() => ctx.players.join(ctx.room.code, "").catch(() => undefined));
    expect(notices).toEqual([]);
  });
});
