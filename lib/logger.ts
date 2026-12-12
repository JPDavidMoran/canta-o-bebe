type Level = "debug" | "info" | "warning" | "error";
type Context = Record<string, unknown>;

const LEVEL_ORDER: Record<Level, number> = { debug: 10, info: 20, warning: 30, error: 40 };
const isProduction = process.env.NODE_ENV === "production";
const minLevel: Level = isProduction ? "info" : "debug";

function write(level: Level, message: string, context: Context): void {
  if (LEVEL_ORDER[level] < LEVEL_ORDER[minLevel]) return;
  const entry = { time: new Date().toISOString(), level, message, ...context };
  const line = isProduction ? JSON.stringify(entry) : `[${level.toUpperCase()}] ${message} ${JSON.stringify(context)}`;
  const stream = level === "error" || level === "warning" ? process.stderr : process.stdout;
  stream.write(`${line}\n`);
}

export const logger = {
  debug: (message: string, context: Context = {}) => write("debug", message, context),
  info: (message: string, context: Context = {}) => write("info", message, context),
  warning: (message: string, context: Context = {}) => write("warning", message, context),
  error: (message: string, context: Context = {}) => write("error", message, context),
};
