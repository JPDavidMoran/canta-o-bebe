import type { Player } from "@/lib/game/types";

type StatKey = "songs" | "shots" | "challenges_done";

const CATEGORIES: { key: StatKey; emoji: string; label: string }[] = [
  { key: "songs", emoji: "🎤", label: "Cantó más" },
  { key: "shots", emoji: "🥃", label: "Tomó más" },
  { key: "challenges_done", emoji: "😇", label: "Cumplió más retos" },
];

const TOP_COUNT = 5;

function topBy(players: readonly Player[], key: StatKey): Player[] {
  return [...players].filter((p) => p[key] > 0).sort((a, b) => b[key] - a[key]).slice(0, TOP_COUNT);
}

export function Leaderboard({ players, large = false }: { players: readonly Player[]; large?: boolean }) {
  return (
    <div className={`grid w-full gap-4 ${large ? "grid-cols-3" : "grid-cols-1"}`}>
      {CATEGORIES.map(({ key, emoji, label }) => (
        <div key={key} className="rounded-3xl bg-panel p-4 text-left">
          <h3 className={`font-display ${large ? "text-4xl" : "text-xl"}`}>{emoji} {label}</h3>
          <ol className={`mt-3 space-y-1 ${large ? "text-3xl" : "text-base"}`}>
            {topBy(players, key).map((player, index) => (
              <li key={player.id} className="flex justify-between gap-2">
                <span className="truncate">{index + 1}. {player.name}</span>
                <span className="font-display">{player[key]}</span>
              </li>
            ))}
            {topBy(players, key).length === 0 && <li className="opacity-50">Nadie todavía</li>}
          </ol>
        </div>
      ))}
    </div>
  );
}
