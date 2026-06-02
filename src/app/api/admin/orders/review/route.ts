import { NextResponse } from "next/server";
import { jsonError, requireRequestUser } from "@/lib/server/http";
import { reviewOrder } from "@/lib/server/store";

export async function POST(request: Request) {
  try {
    const user = await requireRequestUser();
    const body = await request.json();
    const order = await reviewOrder(
      user,
      body.orderId ?? "",
      body.decision === "reject" ? "reject" : "approve",
      body.rejectReason ?? body.note ?? "",
      body.currentPeriodEnd ?? ""
    );
    return NextResponse.json({ order });
  } catch (error) {
    return jsonError(error, 400);
  }
}
