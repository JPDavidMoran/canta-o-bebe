"use client";

import { useState } from "react";
import { hostApi } from "@/lib/client/hostApi";
import { playerName } from "@/lib/game/phase";
import type { Player, Prompt, PromptType } from "@/lib/game/types";
import { Card, ErrorText } from "@/components/shared/ui";
import { useAction } from "@/components/shared/useAction";

export function HostPrompts({ code, prompts, players }: { code: string; prompts: readonly Prompt[]; players: readonly Player[] }) {
  const [type, setType] = useState<PromptType>("reto");
  const { run, pending, error } = useAction();
  const visible = prompts.filter((prompt) => prompt.type === type).reverse();

  return (
    <Card className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="font-bold">💡 Ideas</h2>
        <div className="flex gap-1 text-sm">
          {(["reto", "pregunta"] as const).map((kind) => (
            <button key={kind} onClick={() => setType(kind)} className={`rounded-full px-3 py-1 ${type === kind ? "bg-neon" : "bg-white/10"}`}>
              {kind === "reto" ? "Retos" : "Preguntas"} ({prompts.filter((p) => p.type === kind).length})
            </button>
          ))}
        </div>
      </div>
      <ul className="max-h-96 divide-y divide-white/10 overflow-y-auto">
        {visible.map((prompt) => (
          <li key={prompt.id} className={`flex items-start justify-between gap-3 py-2 ${prompt.used ? "opacity-50" : ""}`}>
            <span className="text-sm">
              {prompt.text}
              <span className="block text-xs opacity-60">{prompt.author_id ? `por ${playerName(players, prompt.author_id)}` : "precargada"}{prompt.used ? " · usada" : ""}</span>
            </span>
            <button className="shrink-0 text-sm text-red-300 underline" disabled={pending}
              onClick={() => run(() => hostApi.deletePrompt(code, prompt.id))}>
              Borrar
            </button>
          </li>
        ))}
      </ul>
      <ErrorText message={error} />
    </Card>
  );
}
