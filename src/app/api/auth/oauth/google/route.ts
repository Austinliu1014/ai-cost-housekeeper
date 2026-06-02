import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ ok: true, reserved: "Google 登录预留。" });
}
