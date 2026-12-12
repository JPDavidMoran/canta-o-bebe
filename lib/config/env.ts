import "server-only";
import { z } from "zod";

const MIN_SECRET_LENGTH = 32;

const serverEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  HOST_USERNAME: z.string().min(1),
  HOST_PASSWORD_HASH: z.string().startsWith("scrypt:"),
  SESSION_SECRET: z.string().min(MIN_SECRET_LENGTH),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | undefined;

/** Fails fast, naming every missing or invalid variable (never their values). */
export function serverEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const names = parsed.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new Error(`Variables de entorno faltantes o inválidas: ${names}`);
  }
  cached = parsed.data;
  return cached;
}
