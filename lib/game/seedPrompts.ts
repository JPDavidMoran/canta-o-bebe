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
  "Dejar que el grupo publique tu estado de WhatsApp por 1 hora.",
  "Llamar a alguien y cantarle \"Cumpleaños feliz\" aunque no sea su cumpleaños.",
  "Escribirle \"te extraño\" a la persona número 5 de tus chats.",
  "Bailar 30 segundos sin música en medio de todos.",
  "Dejar que alguien te haga un peinado ridículo durante 3 rondas.",
  "Imitar a alguien del grupo hasta que adivinen quién es.",
  "Declararte de forma dramática a alguien, estilo telenovela.",
  "Hablar con acento argentino hasta tu próximo turno.",
];

/** Stored without the "¿Quién es más probable que…" prefix, which the UI adds. */
const QUESTIONS = [
  "termine en prisión?",
  "avise que ya está llegando cuando ni siquiera ha salido?",
  "le escriba a su ex esta noche?",
  "se case en Las Vegas?",
  "se haga viral por algo vergonzoso?",
  "llore con una película de Disney?",
  "se quede dormido en su propia fiesta?",
  "tenga una cuenta secreta de Instagram?",
  "se pierda con el GPS encendido?",
  "gaste el sueldo entero en un solo día?",
  "se enamore en este evento?",
  "olvide el nombre de alguien en esta fiesta?",
];

export const SEED_PROMPTS: readonly SeedPrompt[] = [
  ...CHALLENGES.map((text) => ({ type: "reto" as const, text })),
  ...QUESTIONS.map((text) => ({ type: "pregunta" as const, text })),
];
