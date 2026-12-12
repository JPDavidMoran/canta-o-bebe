import { NextResponse, type NextRequest } from "next/server";
import type { VoteChoice } from "@/lib/game/voting";
import { parseBody, parseWith } from "@/lib/http/parseBody";
import type { RouteContext } from "@/lib/http/withHandler";
import { idParamsSchema, roomCodeParamsSchema } from "@/lib/schemas/common";
import { joinSchema, submitPromptSchema, voteSchema } from "@/lib/schemas/guest";
import { services } from "@/lib/services";

type CodeParams = { code: string };
type IdParams = { id: string };

export async function joinRoom(request: NextRequest, context: RouteContext<CodeParams>) {
  const { code } = parseWith(roomCodeParamsSchema, await context.params);
  const { name } = await parseBody(request, joinSchema);
  const player = await services().players.join(code, name);
  return NextResponse.json({ player }, { status: 201 });
}

export async function submitPrompt(request: NextRequest, context: RouteContext<CodeParams>) {
  const { code } = parseWith(roomCodeParamsSchema, await context.params);
  const input = await parseBody(request, submitPromptSchema);
  const prompt = await services().prompts.submit(code, input);
  return NextResponse.json({ prompt }, { status: 201 });
}

export async function castVote(request: NextRequest, context: RouteContext<IdParams>) {
  const { id } = parseWith(idParamsSchema, await context.params);
  const body = await parseBody(request, voteSchema);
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
