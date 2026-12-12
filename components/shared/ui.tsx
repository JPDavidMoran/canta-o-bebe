import type { ButtonHTMLAttributes, ReactNode } from "react";

type Tone = "neon" | "gold" | "mint" | "ghost" | "danger";

const TONES: Record<Tone, string> = {
  neon: "bg-neon text-white",
  gold: "bg-gold text-stage",
  mint: "bg-mint text-stage",
  ghost: "bg-white/10 text-white",
  danger: "bg-red-600 text-white",
};

export function Button({ tone = "neon", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone }) {
  return (
    <button
      {...props}
      className={`rounded-2xl px-5 py-4 text-lg font-bold transition active:scale-95 disabled:opacity-40 ${TONES[tone]} ${className}`}
    />
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-3xl bg-panel p-5 ${className}`}>{children}</section>;
}

export function Title({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <h1 className={`font-display text-4xl leading-tight ${className}`}>{children}</h1>;
}

export function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return <p className="rounded-xl bg-red-500/20 px-4 py-2 text-red-200">{message}</p>;
}

export function Centered({ children }: { children: ReactNode }) {
  return <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-6 text-center">{children}</main>;
}
