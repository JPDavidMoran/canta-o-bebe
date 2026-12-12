import "server-only";
import type { NextRequest, NextResponse } from "next/server";
import { UnauthorizedError } from "@/lib/errors";
import { SESSION_COOKIE, SESSION_TTL_MS } from "@/lib/auth/session";
import { services } from "@/lib/services";

const MS_PER_SECOND = 1000;

export function requireHost(request: NextRequest): void {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!services().hostAuth.isAuthenticated(token)) throw new UnauthorizedError("Inicia sesión como host");
}

export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_TTL_MS / MS_PER_SECOND,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.delete(SESSION_COOKIE);
}

/**
 * Railway's proxy appends the real client address at the end of x-forwarded-for;
 * earlier entries come from the client and could be forged to dodge the login limit.
 */
export function clientKey(request: NextRequest): string {
  return request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "unknown";
}
