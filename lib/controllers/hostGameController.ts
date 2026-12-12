import { NextResponse, type NextRequest } from "next/server";
import { NotFoundError } from "@/lib/errors";
import { requireHost } from "@/lib/http/hostSession";
import { parseBody, parseWith } from "@/lib/http/parseBody";
import type { RouteContext } from "@/lib/http/withHandler";
import { roomCodeParamsSchema } from "@/lib/schemas/common";
import { spinSchema } from "@/lib/schemas/guest";
import {
  closeRoundSchema, deletePromptSchema, kickSchema, overrideSchema, roomActionSchema, roundActionSchema, settingsSchema,
} from "@/lib/schemas/host";
import { services } from "@/lib/services";

export async function createRoom(request: NextRequest) {
  requireHost(request);
  const room = await services().rooms.createRoom();
  return NextResponse.json({ room }, { status: 201 });
}

export async function spin(request: NextRequest, context: RouteContext<{ code: string }>) {
  requireHost(request);
  const { code } = parseWith(roomCodeParamsSchema, await context.params);
  const { kind } = await parseBody(request, spinSchema);
  const round = await services().spin.spin(code, kind);
  return NextResponse.json({ round }, { status: 201 });
}

type HostAction = (body: unknown) => Promise<unknown>;

const HOST_ACTIONS: Record<string, HostAction> = {
  close: (b) => {
    const { roundId, outcome } = parseWith(closeRoundSchema, b);
    return services().lifecycle.close(roundId, outcome ?? null);
  },
  override: (b) => {
    const { roundId, outcome } = parseWith(overrideSchema, b);
    return services().lifecycle.override(roundId, outcome);
  },
  "change-prompt": (b) => services().roundEdits.changePrompt(parseWith(roundActionSchema, b).roundId),
  skip: (b) => services().roundEdits.skip(parseWith(roundActionSchema, b).roundId),
  reset: (b) => services().rooms.reset(parseWith(roomActionSchema, b).code),
  finish: (b) => services().rooms.finish(parseWith(roomActionSchema, b).code),
  kick: (b) => {
    const { code, playerId } = parseWith(kickSchema, b);
    return services().players.kick(code, playerId);
  },
  "delete-prompt": (b) => {
    const { code, promptId } = parseWith(deletePromptSchema, b);
    return services().prompts.remove(code, promptId);
  },
  settings: (b) => {
    const { code, ...settings } = parseWith(settingsSchema, b);
    return services().rooms.updateSettings(code, settings);
  },
};

export async function runHostAction(request: NextRequest, context: RouteContext<{ action: string }>) {
  requireHost(request);
  const { action } = await context.params;
  const run = HOST_ACTIONS[action];
  if (!run) throw new NotFoundError(`Acción desconocida: ${action}`);
  await run(await request.json().catch(() => ({})));
  return NextResponse.json({ ok: true });
}
