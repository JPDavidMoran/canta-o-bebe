import type { Rng } from "@/lib/game/types";
import type { Repositories } from "@/lib/repositories/ports";

export interface ServiceDeps {
  repos: Repositories;
  rng: Rng;
  now: () => Date;
}
