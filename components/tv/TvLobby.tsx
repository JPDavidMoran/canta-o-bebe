"use client";

import { AnimatePresence, motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import type { RoomSnapshot } from "@/lib/client/snapshot";
import { joinUrl } from "@/lib/client/joinUrl";

const QR_SIZE = 360;

export function TvLobby({ snapshot }: { snapshot: RoomSnapshot }) {
  const { room, prompts } = snapshot;
  const players = snapshot.players.filter((player) => player.active);
  const url = joinUrl(room.code);
  const count = (type: string) => prompts.filter((prompt) => prompt.type === type).length;

  return (
    <div className="grid w-full grid-cols-2 items-center gap-12">
      <div className="flex flex-col items-center gap-6">
        <h1 className="font-display text-7xl">🎤🥃 Canta o Bebe</h1>
        <div className="rounded-3xl bg-white p-4">
          <QRCodeSVG value={url} size={QR_SIZE} bgColor="#ffffff" fgColor="#0b0614" />
        </div>
        <p className="font-display text-8xl tracking-[0.3em] text-gold">{room.code}</p>
        <p className="text-2xl opacity-70">Escanea el QR o entra con el código</p>
      </div>
      <div className="flex flex-col gap-6 text-left">
        <p className="font-display text-5xl">👥 {players.length} jugando</p>
        <ul className="flex flex-wrap gap-3">
          <AnimatePresence>
            {players.map((player) => (
              <motion.li
                key={player.id}
                initial={{ opacity: 0, y: 20, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="rounded-full bg-neon px-5 py-2 text-3xl font-bold"
              >
                {player.name}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        <p className="text-3xl opacity-80">{count("reto")} retos · {count("pregunta")} preguntas</p>
      </div>
    </div>
  );
}
