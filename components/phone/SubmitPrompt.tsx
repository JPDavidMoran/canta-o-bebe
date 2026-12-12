"use client";

import { useState } from "react";
import { guestApi } from "@/lib/client/guestApi";
import { MAX_PROMPT_LENGTH, QUESTION_PREFIX } from "@/lib/game/constants";
import type { Prompt, PromptType } from "@/lib/game/types";
import { Button, Card, ErrorText } from "@/components/shared/ui";
import { useAction } from "@/components/shared/useAction";
import { usePlayerSessionContext } from "./PlayerSessionContext";
import { useToast } from "@/components/shared/useToast";

interface SubmitPromptProps {
  code: string;
  prompts: readonly Prompt[];
}

export function SubmitPrompt({ code, prompts }: SubmitPromptProps) {
  const session = usePlayerSessionContext();
  const [type, setType] = useState<PromptType | null>(null);
  const [text, setText] = useState("");
  const { run, pending, error } = useAction();
  const { toast, show } = useToast();
  const count = (kind: PromptType) => prompts.filter((prompt) => prompt.type === kind).length;

  async function submit() {
    if (!type) return;
    const ok = await run(() => guestApi.submitPrompt(code, type, text, session));
    if (!ok) return;
    setText("");
    setType(null);
    show("¡Idea enviada! 🙌");
  }

  return (
    <Card className="flex flex-col gap-3">
      <p className="text-center text-sm opacity-60">{count("reto")} retos · {count("pregunta")} preguntas</p>
      <div className="grid grid-cols-2 gap-3">
        <Button tone={type === "reto" ? "gold" : "ghost"} onClick={() => setType("reto")}>➕ Subir un reto</Button>
        <Button tone={type === "pregunta" ? "gold" : "ghost"} onClick={() => setType("pregunta")}>➕ Subir una pregunta</Button>
      </div>
      {type && (
        <form className="flex flex-col gap-3" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
          {type === "pregunta" && <p className="font-bold">{QUESTION_PREFIX}</p>}
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={MAX_PROMPT_LENGTH}
            rows={3}
            autoFocus
            placeholder={type === "reto" ? "Ej: imitar a un famoso hasta que adivinen" : "Ej: llegue tarde a su propia boda?"}
            className="rounded-2xl bg-white/10 p-3 text-lg"
          />
          <ErrorText message={error} />
          <Button type="submit" disabled={pending || text.trim().length === 0}>{pending ? "Enviando…" : "Enviar"}</Button>
        </form>
      )}
      {toast}
    </Card>
  );
}
