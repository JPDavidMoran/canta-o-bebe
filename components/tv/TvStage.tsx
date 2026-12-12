"use client";

import { AnimatePresence, motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { currentPrompt, type RoomSnapshot } from "@/lib/client/snapshot";
import { joinUrl } from "@/lib/client/joinUrl";
import { roomPhase, type Phase } from "@/lib/game/phase";
import { Leaderboard } from "@/components/shared/Leaderboard";
import { ResultMessage } from "@/components/shared/ResultMessage";
import { Roulette } from "./Roulette";
import { TvChallenge } from "./TvChallenge";
import { TvLobby } from "./TvLobby";
import { TvQuestion } from "./TvQuestion";

const CORNER_QR_SIZE = 120;

function PhaseView({ snapshot, phase }: { snapshot: RoomSnapshot; phase: Phase }) {
  const { round, players, votes } = snapshot;
  const promptText = currentPrompt(snapshot)?.text ?? "";
  if (phase === "finished") {
    return (
      <div className="flex w-full flex-col items-center gap-10">
        <h1 className="font-display text-8xl">🏆 Ranking final</h1>
        <Leaderboard players={players} large />
      </div>
    );
  }
  if (!round || phase === "lobby") return <TvLobby snapshot={snapshot} />;
  if (phase === "spinning") return <Roulette players={players} targetId={round.target_player_id} revealAt={round.reveal_at} />;
  if (phase === "challenge") return <TvChallenge round={round} promptText={promptText} players={players} votes={votes} />;
  if (phase === "question") return <TvQuestion round={round} promptText={promptText} players={players} votes={votes} />;
  return <ResultMessage round={round} players={players} large />;
}

export function TvStage({ snapshot }: { snapshot: RoomSnapshot }) {
  const phase = roomPhase(snapshot.room, snapshot.round);
  const showCornerQr = phase !== "lobby";
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden p-12">
      <AnimatePresence mode="wait">
        <motion.div
          key={`${phase}-${snapshot.round?.id ?? "none"}-${snapshot.round?.prompt_id ?? ""}`}
          className="flex w-full max-w-7xl flex-col items-center text-center"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.35 }}
        >
          <PhaseView snapshot={snapshot} phase={phase} />
        </motion.div>
      </AnimatePresence>
      {showCornerQr && (
        <div className="absolute right-6 bottom-6 flex items-center gap-3 rounded-2xl bg-white/5 p-3">
          <QRCodeSVG value={joinUrl(snapshot.room.code)} size={CORNER_QR_SIZE} bgColor="#ffffff" fgColor="#0b0614" marginSize={2} />
          <span className="font-display text-3xl tracking-widest">{snapshot.room.code}</span>
        </div>
      )}
    </main>
  );
}
