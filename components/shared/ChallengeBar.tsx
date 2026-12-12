"use client";

import { motion } from "framer-motion";
import type { ChallengeTally } from "@/lib/game/tally";

export function ChallengeBar({ tally, large = false }: { tally: ChallengeTally; large?: boolean }) {
  const total = tally.passed + tally.failed;
  const passedShare = total === 0 ? 50 : (tally.passed / total) * 100;
  return (
    <div className="w-full">
      <div className={`flex justify-between font-display ${large ? "text-4xl" : "text-xl"}`}>
        <span>✅ {tally.passed}</span>
        <span>❌ {tally.failed}</span>
      </div>
      <div className={`mt-2 flex overflow-hidden rounded-full bg-red-500 ${large ? "h-14" : "h-6"}`}>
        <motion.div className="h-full bg-mint" initial={false} animate={{ width: `${passedShare}%` }} />
      </div>
    </div>
  );
}
