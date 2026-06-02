import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({
    ok: true,
    provider: "paddle",
    mode: "reserved",
    message: "Paddle webhook is reserved for future automatic payment integration."
  });
}
