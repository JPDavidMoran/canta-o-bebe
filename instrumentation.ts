/** Runs once when the server starts: fail fast if the environment is incomplete. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { serverEnv } = await import("./lib/config/env");
  serverEnv();
}
