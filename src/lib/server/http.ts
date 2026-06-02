import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/store";

export const sessionCookieName = "ai_cost_session";

export async function cookieSessionId() {
  const jar = await cookies();
  return jar.get(sessionCookieName)?.value;
}

export async function requireRequestUser() {
  return requireUser(await cookieSessionId());
}

export function jsonError(error: unknown, status = 400) {
  const message = error instanceof Error ? error.message : "请求失败。";
  console.error("[api_error]", {
    status,
    message,
    stack: error instanceof Error ? error.stack : undefined
  });
  return NextResponse.json({ error: message }, { status });
}

export function setSessionCookie(response: NextResponse, sessionId: string, expiresAt: string) {
  response.cookies.set(sessionCookieName, sessionId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    expires: new Date(expiresAt)
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(sessionCookieName, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: 0
  });
}
