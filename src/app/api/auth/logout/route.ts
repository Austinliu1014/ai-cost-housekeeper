import { NextResponse } from "next/server";
import { clearSessionCookie, cookieSessionId, jsonError } from "@/lib/server/http";
import { logoutSession } from "@/lib/server/store";

export async function POST() {
  try {
    const sessionId = await cookieSessionId();
    if (sessionId) await logoutSession(sessionId);
    const response = NextResponse.json({ ok: true });
    clearSessionCookie(response);
    return response;
  } catch (error) {
    return jsonError(error, 400);
  }
}
