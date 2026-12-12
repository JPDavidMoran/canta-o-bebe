import type { Rng } from "@/lib/game/types";
import type { RoomNotifier } from "@/lib/realtime/ports";
import type { Repositories } from "@/lib/repositories/ports";

export interface ServiceDeps {
  repos: Repositories;
  rng: Rng;
  now: () => Date;
  notifier: RoomNotifier;
}
