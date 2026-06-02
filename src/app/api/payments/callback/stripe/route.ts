import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({
    ok: true,
    reserved: "Stripe Webhook 预留。正式接入时必须校验 webhook signature，并做幂等处理。"
  });
}
