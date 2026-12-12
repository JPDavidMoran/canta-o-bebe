import { NextResponse, type NextRequest } from "next/server";
import type { VoteChoice } from "@/lib/game/voting";
import { parseBody, parseWith } from "@/lib/http/parseBody";
import { requirePlayer } from "@/lib/http/playerSession";
import type { RouteContext } from "@/lib/http/withHandler";
import { idParamsSchema, roomCodeParamsSchema, roomPromptParamsSchema } from "@/lib/schemas/common";
import { editPromptSchema, joinSchema, removeOwnPromptSchema, submitPromptSchema, voteSchema } from "@/lib/schemas/guest";
import { services } from "@/lib/services";

type CodeParams = { code: string };
type IdParams = { id: string };
type RoomPromptParams = { code: string; id: string };

export async function joinRoom(request: NextRequest, context: RouteContext<CodeParams>) {
  const { code } = parseWith(roomCodeParamsSchema, await context.params);
  const { name } = await parseBody(request, joinSchema);
  const player = await services().players.join(code, name);
  const token = services().playerAuth.issueToken(player.id);
  return NextResponse.json({ player, token }, { status: 201 });
}

export async function submitPrompt(request: NextRequest, context: RouteContext<CodeParams>) {
  const { code } = parseWith(roomCodeParamsSchema, await context.params);
  const input = await parseBody(request, submitPromptSchema);
  requirePlayer(request, input.authorId);
  const prompt = await services().prompts.submit(code, input);
  return NextResponse.json({ prompt }, { status: 201 });
}

export async function editOwnPrompt(request: NextRequest, context: RouteContext<RoomPromptParams>) {
  const { code, id } = parseWith(roomPromptParamsSchema, await context.params);
  const { authorId, text } = await parseBody(request, editPromptSchema);
  requirePlayer(request, authorId);
  await services().prompts.editOwn(code, id, authorId, text);
  return NextResponse.json({ ok: true });
}

export async function removeOwnPrompt(request: NextRequest, context: RouteContext<RoomPromptParams>) {
  const { code, id } = parseWith(roomPromptParamsSchema, await context.params);
  const { authorId } = await parseBody(request, removeOwnPromptSchema);
  requirePlayer(request, authorId);
  await services().prompts.removeOwn(code, id, authorId);
  return NextResponse.json({ ok: true });
}

export async function castVote(request: NextRequest, context: RouteContext<IdParams>) {
  const { id } = parseWith(idParamsSchema, await context.params);
  const body = await parseBody(request, voteSchema);
  requirePlayer(request, body.voterId);
  const choice: VoteChoice = "passed" in body ? { passed: body.passed } : { votedPlayerId: body.votedPlayerId };
  await services().votes.vote(id, body.voterId, choice);
  return NextResponse.json({ ok: true }, { status: 201 });
}

/** Called by the TV and the host when a local timer runs out; the server re-checks the time. */
export async function advanceRound(_request: NextRequest, context: RouteContext<IdParams>) {
  const { id } = parseWith(idParamsSchema, await context.params);
  const transition = await services().lifecycle.advance(id);
  return NextResponse.json({ transition });
}
