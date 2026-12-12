"use client";

import { currentPrompt, type RoomSnapshot } from "@/lib/client/snapshot";
import type { Phase } from "@/lib/game/phase";
import type { Player } from "@/lib/game/types";
import { ResultMessage } from "@/components/shared/ResultMessage";
import { Card } from "@/components/shared/ui";
import { ChallengeVote } from "./ChallengeVote";
import { QuestionVote } from "./QuestionVote";

interface PhoneRoundProps {
  snapshot: RoomSnapshot;
  phase: Phase;
  me: Player;
}

export function PhoneRound({ snapshot, phase, me }: PhoneRoundProps) {
  const { round, players, votes } = snapshot;
  const prompt = currentPrompt(snapshot);

  if (phase === "spinning") {
    return <Card className="text-center"><p className="animate-pulse font-display text-3xl">🎡 Girando la ruleta…</p></Card>;
  }
  if (phase === "challenge" && round) {
    return <ChallengeVote round={round} promptText={prompt?.text ?? ""} players={players} votes={votes} me={me} />;
  }
  if (phase === "question" && round) {
    return <QuestionVote round={round} promptText={prompt?.text ?? ""} players={players} votes={votes} me={me} />;
  }
  if (phase === "result" && round) {
    return <Card className="text-center"><ResultMessage round={round} players={players} /></Card>;
  }
  if (phase === "finished") {
    return <Card className="text-center"><p className="font-display text-3xl">🏁 ¡Se acabó el juego!</p></Card>;
  }
  return (
    <Card className="text-center">
      <p className="text-xl">Esperando que giren la ruleta… 🎡</p>
      <p className="mt-1 text-sm opacity-60">Mientras tanto, ¡sube retos y preguntas!</p>
    </Card>
  );
}
