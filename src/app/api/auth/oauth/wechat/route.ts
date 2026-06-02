import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ ok: true, reserved: "微信登录预留。" });
}
