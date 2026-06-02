import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({
    ok: true,
    reserved: "邮箱验证码 / magic link 预留。正式接入时通过 EMAIL_PROVIDER 发送一次性登录链接。"
  });
}
