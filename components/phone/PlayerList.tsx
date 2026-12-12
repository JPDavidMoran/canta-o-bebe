import type { Player } from "@/lib/game/types";

export function PlayerList({ players, meId }: { players: readonly Player[]; meId: string }) {
  return (
    <section className="rounded-3xl bg-panel p-5">
      <h2 className="mb-3 font-bold">👥 {players.length} jugando</h2>
      <ul className="flex flex-wrap gap-2">
        {players.map((player) => (
          <li key={player.id} className={`rounded-full px-3 py-1 text-sm ${player.id === meId ? "bg-neon" : "bg-white/10"}`}>
            {player.name}
          </li>
        ))}
      </ul>
    </section>
  );
}
