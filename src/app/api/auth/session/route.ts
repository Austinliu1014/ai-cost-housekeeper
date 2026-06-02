import { NextResponse } from "next/server";
import { cookieSessionId } from "@/lib/server/http";
import { getAccountState, getSessionUser, getSettings } from "@/lib/server/store";

export async function GET() {
  const user = await getSessionUser(await cookieSessionId());
  const settings = user ? await getSettings(user.id) : null;
  const account = user ? await getAccountState(user.id) : null;
  return NextResponse.json({ user, settings, account });
}
