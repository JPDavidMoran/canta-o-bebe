import { z } from "zod";
import { MAX_VOTE_SECONDS, MIN_VOTE_SECONDS } from "@/lib/game/constants";
import { CHALLENGE_OUTCOMES, ROULETTE_MODES } from "@/lib/game/types";
import { idSchema, roomCodeSchema } from "./common";

const MAX_CREDENTIAL_LENGTH = 200;

export const loginSchema = z.object({
  username: z.string().min(1, "Escribe el usuario").max(MAX_CREDENTIAL_LENGTH),
  password: z.string().min(1, "Escribe la contraseña").max(MAX_CREDENTIAL_LENGTH),
});

export const roundActionSchema = z.object({ roundId: idSchema });

export const closeRoundSchema = roundActionSchema.extend({ outcome: z.enum(CHALLENGE_OUTCOMES).optional() });

export const overrideSchema = roundActionSchema.extend({ outcome: z.enum(CHALLENGE_OUTCOMES) });

export const roomActionSchema = z.object({ code: roomCodeSchema });

export const kickSchema = roomActionSchema.extend({ playerId: idSchema });

export const deletePromptSchema = roomActionSchema.extend({ promptId: idSchema });

export const settingsSchema = roomActionSchema
  .extend({
    roulette_mode: z.enum(ROULETTE_MODES).optional(),
    vote_seconds: z.number().int().min(MIN_VOTE_SECONDS).max(MAX_VOTE_SECONDS).optional(),
  })
  .refine((s) => s.roulette_mode !== undefined || s.vote_seconds !== undefined, "No hay cambios que guardar");
