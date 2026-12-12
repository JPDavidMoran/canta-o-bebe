import { joinNames, playerName } from "@/lib/game/phase";
import { isChallengeResult, type Player, type Round } from "@/lib/game/types";

export interface ResultCopy {
  emoji: string;
  headline: string;
}

export function resultCopy(round: Round, players: readonly Player[]): ResultCopy {
  if (!round.result) return { emoji: "⏳", headline: "Calculando…" };
  if (isChallengeResult(round.result)) {
    const name = playerName(players, round.target_player_id);
    return round.result.outcome === "pass"
      ? { emoji: "🎉", headline: `¡${name} cumplió!` }
      : { emoji: "🥃🎤", headline: `${name}: shot + canción` };
  }
  const names = round.result.winners.map((id) => playerName(players, id));
  if (names.length === 0) return { emoji: "🤷", headline: "Nadie votó: nadie canta" };
  return { emoji: "🎤", headline: `${joinNames(names)} ${names.length > 1 ? "cantan" : "canta"}` };
}

export function ResultMessage({ round, players, large = false }: { round: Round; players: readonly Player[]; large?: boolean }) {
  const { emoji, headline } = resultCopy(round, players);
  return (
    <div className="flex flex-col items-center gap-3">
      <span className={large ? "text-[10rem] leading-none" : "text-7xl"}>{emoji}</span>
      <p className={`font-display ${large ? "text-7xl" : "text-3xl"}`}>{headline}</p>
    </div>
  );
}
