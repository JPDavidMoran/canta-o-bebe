import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { clearSessionCookie, clientKey, setSessionCookie } from "@/lib/http/hostSession";
import { parseBody } from "@/lib/http/parseBody";
import { loginSchema } from "@/lib/schemas/host";
import { services } from "@/lib/services";

export async function login(request: NextRequest) {
  const { username, password } = await parseBody(request, loginSchema);
  const token = services().hostAuth.login(username, password, clientKey(request));
  const response = NextResponse.json({ authenticated: true });
  setSessionCookie(response, token);
  return response;
}

export async function logout() {
  const response = NextResponse.json({ authenticated: false });
  clearSessionCookie(response);
  return response;
}

export async function session(request: NextRequest) {
  const authenticated = services().hostAuth.isAuthenticated(request.cookies.get(SESSION_COOKIE)?.value);
  return NextResponse.json({ authenticated });
}
