import { QUESTION_PREFIX } from "@/lib/game/constants";

export function QuestionText({ text, className = "" }: { text: string; className?: string }) {
  return (
    <p className={className}>
      <span className="block opacity-70">{QUESTION_PREFIX}</span>
      <span className="font-display">{text}</span>
    </p>
  );
}
