import "server-only";
import { createLoginRateLimiter } from "@/lib/auth/loginRateLimiter";
import { serverEnv } from "@/lib/config/env";
import { createSupabaseRepositories } from "@/lib/repositories/supabase";
import type { ServiceDeps } from "./deps";
import { createHostAuthService } from "./hostAuthService";
import { createPlayerService } from "./playerService";
import { createPromptService } from "./promptService";
import { createRoomService } from "./roomService";
import { createRoundEditService } from "./roundEditService";
import { createRoundLifecycleService } from "./roundLifecycleService";
import { createSpinService } from "./spinService";
import { createVoteService } from "./voteService";

function buildServices() {
  const deps: ServiceDeps = { repos: createSupabaseRepositories(), rng: Math.random, now: () => new Date() };
  const env = serverEnv();
  const lifecycle = createRoundLifecycleService(deps);
  return {
    rooms: createRoomService(deps),
    players: createPlayerService(deps),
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
