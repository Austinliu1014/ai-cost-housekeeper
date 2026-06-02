import { NextResponse } from "next/server";
import { jsonError, setSessionCookie } from "@/lib/server/http";
import { assertRateLimit, rateLimitKey } from "@/lib/server/rate-limit";
import { loginUser } from "@/lib/server/store";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    assertRateLimit(
      rateLimitKey(request, "auth:login", body.demo ? "demo" : body.email ?? ""),
      10,
      10 * 60 * 1000,
      "登录请求过于频繁，请稍后再试。"
    );
    const { user, session } = await loginUser(body.email ?? "", body.password ?? "", Boolean(body.demo));
    const response = NextResponse.json({ user });
    setSessionCookie(response, session.id, session.expiresAt);
    return response;
  } catch (error) {
    return jsonError(error, 401);
  }
}
