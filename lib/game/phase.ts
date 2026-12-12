import type { Player, Room, Round } from "./types";

export type Phase = "lobby" | "spinning" | "challenge" | "question" | "result" | "finished";

/** What every screen should show right now, derived only from the room and its current round. */
export function roomPhase(room: Pick<Room, "status">, round: Pick<Round, "status"> | null): Phase {
  if (room.status === "finished") return "finished";
  if (!round) return "lobby";
  switch (round.status) {
    case "spinning":
      return "spinning";
    case "revealed":
      return "challenge";
    case "voting":
      return "question";
    case "result":
      return "result";
    case "skipped":
      return "lobby";
  }
}

export function playerName(players: readonly Player[], id: string | null): string {
  return players.find((player) => player.id === id)?.name ?? "Alguien";
}

export function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} y ${names[names.length - 1]}`;
}
