import { joinNames, playerName } from "@/lib/game/phase";
import { pendingVoterIds } from "@/lib/game/roundFlow";
import type { Player, Round, Vote } from "@/lib/game/types";

/** Someone who left without being kicked keeps a question waiting and can come up on the roulette. */
export function HostPendingVoters({ round, players, votes }: { round: Round; players: readonly Player[]; votes: readonly Vote[] }) {
  const pending = pendingVoterIds(round, players, votes);
  if (pending.length === 0) return null;
  return (
    <p className="text-sm opacity-70">
      ⏳ Faltan: {joinNames(pending.map((id) => playerName(players, id)))}
      <span className="block text-xs opacity-70">Si alguien ya se fue, sácalo en Jugadores para no esperarlo.</span>
    </p>
  );
}
