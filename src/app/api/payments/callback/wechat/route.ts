import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({
    ok: true,
    reserved: "微信支付回调预留。正式接入时必须验签，并保证订单只能开通一次。"
  });
}
