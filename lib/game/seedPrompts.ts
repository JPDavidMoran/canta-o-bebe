import type { PromptType } from "./types";

export interface SeedPrompt {
  type: PromptType;
  text: string;
}

const CHALLENGES = [
  "Llamar a tu pareja y decirle que estás embarazada (chicos: llamar a mamá y decirle que embarazaste a alguien). Tienes 1 minuto para aclarar que es broma.",
  "Hacer una videollamada y besar el teléfono durante 20 segundos mientras hablas.",
  "Cantarle una canción romántica a capela a alguien del grupo.",
  "Mandar una nota de voz cantando a un contacto que elija el grupo.",
  "Llamar a alguien y cantarle \"Cumpleaños feliz\" aunque no sea su cumpleaños.",
  "Escribirle \"te extraño\" a la persona número 5 de tus chats.",
  "Bailar 30 segundos sin música en medio de todos.",
  "Imitar a alguien del grupo hasta que adivinen quién es.",
  "Declararte de forma dramática a alguien, estilo telenovela.",
  "Hablar con acento argentino hasta tu próximo turno.",
];

/** Stored without the "¿Quién es más probable que…" prefix, which the UI adds. */
const QUESTIONS = [
  "termine en prisión?",
  "avise que ya está llegando cuando ni siquiera ha salido?",
  "le escriba a su ex esta noche?",
  "se haga viral por algo vergonzoso?",
  "llore con una película de Disney?",
  "tenga una cuenta secreta de Instagram?",
  "gaste el sueldo entero en un solo día?",
  "se enamore en este evento?",
];

export const SEED_PROMPTS: readonly SeedPrompt[] = [
  ...CHALLENGES.map((text) => ({ type: "reto" as const, text })),
  ...QUESTIONS.map((text) => ({ type: "pregunta" as const, text })),
];
