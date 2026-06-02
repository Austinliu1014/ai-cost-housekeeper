import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({
    ok: true,
    reserved: "找回密码预留。正式接入时生成短期 token，并通过邮件发送重置链接。"
  });
}
