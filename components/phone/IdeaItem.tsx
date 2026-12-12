"use client";

import { useState } from "react";
import { guestApi } from "@/lib/client/guestApi";
import { MAX_PROMPT_LENGTH } from "@/lib/game/constants";
import { playerName } from "@/lib/game/phase";
import type { Player, Prompt } from "@/lib/game/types";
import { Button, ErrorText } from "@/components/shared/ui";
import { useAction } from "@/components/shared/useAction";
import { usePlayerSessionContext } from "./PlayerSessionContext";

interface IdeaItemProps {
  code: string;
  prompt: Prompt;
  me: Player;
  players: readonly Player[];
}

function authorLabel(prompt: Prompt, me: Player, players: readonly Player[]): string {
  if (!prompt.author_id) return "precargada";
  return prompt.author_id === me.id ? "por ti" : `por ${playerName(players, prompt.author_id)}`;
}

export function IdeaItem({ code, prompt, me, players }: IdeaItemProps) {
  const session = usePlayerSessionContext();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(prompt.text);
  const { run, pending, error } = useAction();
  const canManage = prompt.author_id === me.id && !prompt.used;

  async function save() {
    if (await run(() => guestApi.editPrompt(code, prompt.id, session, draft))) setEditing(false);
  }

  function remove() {
    if (window.confirm("¿Borrar esta idea?")) void run(() => guestApi.removePrompt(code, prompt.id, session));
  }

  return (
    <li className={`flex flex-col gap-2 py-3 ${prompt.used ? "opacity-50" : ""}`}>
      {editing ? (
        <textarea value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={MAX_PROMPT_LENGTH} rows={3}
          className="rounded-xl bg-white/10 p-2" autoFocus />
      ) : (
        <p>{prompt.text}</p>
      )}
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="opacity-70">
          {authorLabel(prompt, me, players)} · {prompt.used ? "ya salió" : <span className="text-mint">disponible</span>}
        </span>
        {canManage && !editing && (
          <span className="flex gap-3">
            <button className="underline" disabled={pending} onClick={() => { setDraft(prompt.text); setEditing(true); }}>Editar</button>
            <button className="text-red-300 underline" disabled={pending} onClick={remove}>Borrar</button>
          </span>
        )}
      </div>
      {editing && (
        <div className="grid grid-cols-2 gap-2">
          <Button tone="ghost" className="py-2 text-sm" disabled={pending} onClick={() => setEditing(false)}>Cancelar</Button>
          <Button className="py-2 text-sm" disabled={pending || draft.trim().length === 0} onClick={() => void save()}>Guardar</Button>
        </div>
      )}
      <ErrorText message={error} />
    </li>
  );
}
