"use client";

import { motion } from "framer-motion";
import type { Player } from "@/lib/game/types";

const FULL_TURNS = 6;
const MIN_SPIN_SECONDS = 1;
const MS_PER_SECOND = 1000;
const SEGMENT_COLORS = ["#ff3ea5", "#7c3aed", "#ffc53d", "#0ea5e9", "#3ef0a5", "#f97316"];

function wheelPlayers(players: readonly Player[], targetId: string | null): Player[] {
  const active = players.filter((player) => player.active || player.id === targetId);
  return active.length > 0 ? active : [...players];
}

function wheelBackground(count: number): string {
  const segment = 360 / count;
  const stops = Array.from({ length: count }, (_, i) => {
    const color = SEGMENT_COLORS[i % SEGMENT_COLORS.length];
    return `${color} ${i * segment}deg ${(i + 1) * segment}deg`;
  });
  return `conic-gradient(${stops.join(", ")})`;
}

/** The wheel lands on the player the server already chose; the animation only shows it. */
export function Roulette({ players, targetId, revealAt }: { players: readonly Player[]; targetId: string | null; revealAt: string | null }) {
  const slots = wheelPlayers(players, targetId);
  const segment = 360 / slots.length;
  const targetIndex = Math.max(0, slots.findIndex((player) => player.id === targetId));
  const finalRotation = FULL_TURNS * 360 + (360 - (targetIndex * segment + segment / 2));
  const remainingMs = revealAt ? new Date(revealAt).getTime() - Date.now() : 0;
  const duration = Math.max(MIN_SPIN_SECONDS, remainingMs / MS_PER_SECOND);

  return (
    <div className="flex flex-col items-center gap-8">
      <h1 className="font-display text-6xl">🎡 ¿A quién le toca?</h1>
      <div className="relative size-[68vh]">
        <div className="absolute -top-6 left-1/2 z-10 -translate-x-1/2 border-x-[28px] border-t-[48px] border-x-transparent border-t-white drop-shadow-lg" />
        <motion.div
          className="relative size-full rounded-full border-8 border-white shadow-[0_0_80px_rgba(255,62,165,0.5)]"
          style={{ background: wheelBackground(slots.length) }}
          initial={{ rotate: 0 }}
          animate={{ rotate: finalRotation }}
          transition={{ duration, ease: [0.12, 0.7, 0.18, 1] }}
        >
          {slots.map((player, index) => (
            <div key={player.id} className="absolute inset-0 flex justify-center" style={{ transform: `rotate(${index * segment + segment / 2}deg)` }}>
              <span className="mt-[5%] max-h-[40%] truncate font-display text-2xl text-white [text-orientation:mixed] [writing-mode:vertical-rl] drop-shadow">
                {player.name}
              </span>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
}
