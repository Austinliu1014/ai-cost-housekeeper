import { NextResponse } from "next/server";
import { jsonError, requireRequestUser } from "@/lib/server/http";
import { submitManualPayment } from "@/lib/server/store";

export async function POST(request: Request) {
  try {
    const user = await requireRequestUser();
    const body = await request.json();
    const result = await submitManualPayment(user.id, {
      orderId: body.orderId ?? "",
      amountPaid: body.amountPaid,
      paymentMethod: body.paymentMethod ?? "other",
      payerName: body.payerName ?? "",
      payerAccount: body.payerAccount ?? "",
      paidAtUserInput: body.paidAtUserInput ?? "",
      proofImageUrl: body.proofImageUrl ?? body.proofUrl ?? "",
      note: body.note ?? ""
    });
    return NextResponse.json(result);
  } catch (error) {
    return jsonError(error, 400);
  }
}
