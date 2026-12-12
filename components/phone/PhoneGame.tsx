"use client";

import { roomPhase } from "@/lib/game/phase";
import type { RoomSnapshot } from "@/lib/client/snapshot";
import type { Player } from "@/lib/game/types";
import { Leaderboard } from "@/components/shared/Leaderboard";
import { IdeasList } from "./IdeasList";
import { PhoneRound } from "./PhoneRound";
import { PlayerList } from "./PlayerList";
import { SubmitPrompt } from "./SubmitPrompt";

export function PhoneGame({ snapshot, me }: { snapshot: RoomSnapshot; me: Player }) {
  const phase = roomPhase(snapshot.room, snapshot.round);
  const activePlayers = snapshot.players.filter((player) => player.active);

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-4 pb-28">
      <header className="flex items-baseline justify-between">
        <h1 className="font-display text-2xl">Hola, {me.name} 👋</h1>
        <span className="text-sm opacity-60">Sala {snapshot.room.code}</span>
      </header>
      <PhoneRound snapshot={snapshot} phase={phase} me={me} />
      {phase === "finished" ? (
        <Leaderboard players={snapshot.players} />
      ) : (
        <>
          <SubmitPrompt code={snapshot.room.code} authorId={me.id} prompts={snapshot.prompts} />
          <IdeasList code={snapshot.room.code} me={me} prompts={snapshot.prompts} players={snapshot.players} />
        </>
      )}
      <PlayerList players={activePlayers} meId={me.id} />
    </main>
  );
}
