import { NextResponse } from "next/server";
import { jsonError, requireRequestUser } from "@/lib/server/http";
import { createOrder } from "@/lib/server/store";
import type { PaymentProvider, PlanCode } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const user = await requireRequestUser();
    const body = await request.json();
    const result = await createOrder(
      user.id,
      (body.planCode ?? "pro_monthly") as PlanCode,
      (body.provider ?? "manual") as PaymentProvider
    );
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return jsonError(error, 400);
  }
}
