import "server-only";
import { createLoginRateLimiter } from "@/lib/auth/loginRateLimiter";
import { serverEnv } from "@/lib/config/env";
import { logger } from "@/lib/logger";
import { createBroadcastSender } from "@/lib/realtime/supabaseBroadcast";
import { createThrottledNotifier } from "@/lib/realtime/throttledNotifier";
import { serverSupabase } from "@/lib/supabase/server";
import { createSupabaseRepositories } from "@/lib/repositories/supabase";
import type { ServiceDeps } from "./deps";
import { createHostAuthService } from "./hostAuthService";
import { createPlayerAuthService } from "./playerAuthService";
import { createPlayerService } from "./playerService";
import { createPromptService } from "./promptService";
import { createRoomService } from "./roomService";
import { createRoundEditService } from "./roundEditService";
import { createRoundLifecycleService } from "./roundLifecycleService";
import { createSpinService } from "./spinService";
import { createVoteService } from "./voteService";

/**
 * At most ~3 notices per second per room, whatever the burst (16 votes, a cycle reset that
 * touches every player): each notice costs one Realtime message per open screen.
 */
const NOTIFY_WINDOW_MS = 300;

function roomNotifier() {
  return createThrottledNotifier({
    windowMs: NOTIFY_WINDOW_MS,
    send: createBroadcastSender(serverSupabase()),
    // Screens still reload every few seconds, so a lost notice only delays them.
    onError: (roomId, error) => logger.warning("room notice failed", { roomId, error: String(error) }),
  });
}

function buildServices() {
  const deps: ServiceDeps = {
    repos: createSupabaseRepositories(),
    rng: Math.random,
    now: () => new Date(),
    notifier: roomNotifier(),
  };
  const env = serverEnv();
  const lifecycle = createRoundLifecycleService(deps);
  return {
    rooms: createRoomService(deps),
    players: createPlayerService(deps),
    playerAuth: createPlayerAuthService({ secret: env.SESSION_SECRET }),
    prompts: createPromptService(deps),
    spin: createSpinService(deps),
    lifecycle,
    votes: createVoteService(deps, lifecycle),
    roundEdits: createRoundEditService(deps),
    hostAuth: createHostAuthService({
      credentials: { username: env.HOST_USERNAME, passwordHash: env.HOST_PASSWORD_HASH },
      sessionSecret: env.SESSION_SECRET,
      limiter: createLoginRateLimiter(),
      now: deps.now,
    }),
  };
}

export type Services = ReturnType<typeof buildServices>;

let instance: Services | undefined;

/** Composition root: the only place that wires concrete repositories into services. */
export function services(): Services {
  instance ??= buildServices();
  return instance;
}
