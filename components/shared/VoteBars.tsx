"use client";

import { motion } from "framer-motion";
import type { QuestionTallyEntry } from "@/lib/game/tally";

interface VoteBarsProps {
  entries: readonly QuestionTallyEntry[];
  large?: boolean;
}

/** Horizontal live bars, most voted first. */
export function VoteBars({ entries, large = false }: VoteBarsProps) {
  const max = Math.max(1, ...entries.map((entry) => entry.votes));
  return (
    <ul className={`flex w-full flex-col ${large ? "gap-3" : "gap-2"}`}>
      {entries.map(({ player, votes }) => (
        <motion.li layout key={player.id} className={`flex items-center gap-3 ${large ? "text-3xl" : "text-base"}`}>
          <span className={`${large ? "w-56" : "w-28"} truncate text-left font-bold`}>{player.name}</span>
          <div className={`relative flex-1 overflow-hidden rounded-full bg-white/10 ${large ? "h-12" : "h-6"}`}>
            <motion.div
              className="h-full rounded-full bg-neon"
              initial={false}
              animate={{ width: `${(votes / max) * 100}%` }}
              transition={{ type: "spring", stiffness: 120, damping: 20 }}
            />
          </div>
          <span className={`${large ? "w-14" : "w-8"} text-right font-display`}>{votes}</span>
        </motion.li>
      ))}
    </ul>
  );
}
