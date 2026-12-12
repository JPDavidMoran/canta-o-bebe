import { NextResponse, type NextRequest } from "next/server";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";

export interface RouteContext<P> {
  params: Promise<P>;
}

type Handler<P> = (request: NextRequest, context: RouteContext<P>) => Promise<Response>;

function errorResponse(error: unknown, path: string): Response {
  if (error instanceof AppError) return NextResponse.json({ error: error.message }, { status: error.status });
  const detail = error instanceof Error ? { name: error.name, message: error.message, stack: error.stack } : { error };
  logger.error("Unhandled error", { path, ...detail });
  return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
}

/** Global error handler + request log (method, path, status, duration) for every route. */
export function withHandler<P = Record<string, never>>(handler: Handler<P>): Handler<P> {
  return async (request, context) => {
    const startedAt = performance.now();
    const path = request.nextUrl.pathname;
    let response: Response;
    try {
      response = await handler(request, context);
    } catch (error) {
      response = errorResponse(error, path);
    }
    const durationMs = Math.round(performance.now() - startedAt);
    logger.info("request", { method: request.method, path, status: response.status, durationMs });
    return response;
  };
}
