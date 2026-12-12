import { z } from "zod";
import { MAX_NAME_LENGTH, MAX_PROMPT_LENGTH } from "@/lib/game/constants";
import { PROMPT_TYPES, SPIN_KINDS } from "@/lib/game/types";
import { idSchema } from "./common";

export const joinSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Escribe tu nombre")
    .max(MAX_NAME_LENGTH, `Máximo ${MAX_NAME_LENGTH} caracteres`),
});

export const submitPromptSchema = z.object({
  type: z.enum(PROMPT_TYPES),
  text: z
    .string()
    .trim()
    .min(1, "Escribe tu idea")
    .max(MAX_PROMPT_LENGTH, `Máximo ${MAX_PROMPT_LENGTH} caracteres`),
  authorId: idSchema,
});

const promptTextSchema = submitPromptSchema.shape.text;

export const editPromptSchema = z.object({ authorId: idSchema, text: promptTextSchema });

export const removeOwnPromptSchema = z.object({ authorId: idSchema });

export const voteSchema = z.union([
  z.object({ voterId: idSchema, passed: z.boolean() }).strict(),
  z.object({ voterId: idSchema, votedPlayerId: idSchema }).strict(),
]);

export const spinSchema = z.object({ kind: z.enum(SPIN_KINDS) });
