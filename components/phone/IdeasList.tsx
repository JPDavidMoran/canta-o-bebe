"use client";

import { useState } from "react";
import { QUESTION_PREFIX } from "@/lib/game/constants";
import type { Player, Prompt, PromptType } from "@/lib/game/types";
import { IdeaItem } from "./IdeaItem";

const TABS: { type: PromptType; label: string }[] = [
  { type: "reto", label: "😈 Retos" },
  { type: "pregunta", label: "❓ Preguntas" },
];

/** Available ideas first, newest first within each group. */
function sortForReading(prompts: readonly Prompt[]): Prompt[] {
  return [...prompts].sort((a, b) => Number(a.used) - Number(b.used) || b.created_at.localeCompare(a.created_at));
}

interface IdeasListProps {
  code: string;
  me: Player;
  prompts: readonly Prompt[];
  players: readonly Player[];
}

export function IdeasList({ code, me, prompts, players }: IdeasListProps) {
  const [tab, setTab] = useState<PromptType>("reto");
  const visible = sortForReading(prompts.filter((prompt) => prompt.type === tab));
  const available = visible.filter((prompt) => !prompt.used).length;

  return (
    <section className="rounded-3xl bg-panel p-5">
      <h2 className="mb-3 font-bold">💡 Ideas de la sala</h2>
      <div className="grid grid-cols-2 gap-2">
        {TABS.map(({ type, label }) => (
          <button key={type} onClick={() => setTab(type)}
            className={`rounded-2xl py-3 font-bold ${tab === type ? "bg-neon" : "bg-white/10"}`}>
            {label} ({prompts.filter((prompt) => prompt.type === type).length})
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs opacity-60">
        {available} disponibles · solo puedes editar o borrar las tuyas que aún no salieron
      </p>
      {tab === "pregunta" && <p className="mt-2 text-sm font-bold">{QUESTION_PREFIX}</p>}
      <ul className="max-h-[60vh] divide-y divide-white/10 overflow-y-auto">
        {visible.map((prompt) => <IdeaItem key={prompt.id} code={code} prompt={prompt} me={me} players={players} />)}
        {visible.length === 0 && <li className="py-3 opacity-50">Todavía no hay ideas de este tipo.</li>}
      </ul>
    </section>
  );
}
