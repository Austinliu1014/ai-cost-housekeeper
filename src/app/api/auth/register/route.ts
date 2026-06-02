import { NextResponse } from "next/server";
import { jsonError, setSessionCookie } from "@/lib/server/http";
import { assertRateLimit, rateLimitKey } from "@/lib/server/rate-limit";
import { loginUser, registerUser } from "@/lib/server/store";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    assertRateLimit(
      rateLimitKey(request, "auth:register", body.email ?? ""),
      5,
      15 * 60 * 1000,
      "注册请求过于频繁，请稍后再试。"
    );
    const user = await registerUser(body.email ?? "", body.password ?? "", body.name ?? "");
    const login = await loginUser(user.email, body.password ?? "");
    const response = NextResponse.json({ user: login.user });
    setSessionCookie(response, login.session.id, login.session.expiresAt);
    return response;
  } catch (error) {
    return jsonError(error, 400);
  }
}
