import { NextResponse } from "next/server";
import { jsonError, setSessionCookie } from "@/lib/server/http";
import { loginUser } from "@/lib/server/store";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { user, session } = await loginUser(body.email ?? "", body.password ?? "", Boolean(body.demo));
    const response = NextResponse.json({ user });
    setSessionCookie(response, session.id, session.expiresAt);
    return response;
  } catch (error) {
    return jsonError(error, 401);
  }
}
