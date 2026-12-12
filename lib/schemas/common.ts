import { z } from "zod";
import { ROOM_CODE_LENGTH } from "@/lib/game/constants";

const ROOM_CODE_PATTERN = new RegExp(`^[A-Z]{${ROOM_CODE_LENGTH}}$`);

export const roomCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(ROOM_CODE_PATTERN, `El código de sala son ${ROOM_CODE_LENGTH} letras`);

export const idSchema = z.uuid({ message: "Identificador inválido" });

export const roomCodeParamsSchema = z.object({ code: roomCodeSchema });
export const idParamsSchema = z.object({ id: idSchema });
export const roomPromptParamsSchema = z.object({ code: roomCodeSchema, id: idSchema });
