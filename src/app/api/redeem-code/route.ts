import { NextResponse } from "next/server";
import { jsonError, requireRequestUser } from "@/lib/server/http";
import { redeemMembershipCode } from "@/lib/server/store";

export async function POST(request: Request) {
  try {
    const user = await requireRequestUser();
    const body = await request.json();
    const result = await redeemMembershipCode(user.id, body.code ?? "");
    return NextResponse.json(result);
  } catch (error) {
    return jsonError(error, 400);
  }
}
