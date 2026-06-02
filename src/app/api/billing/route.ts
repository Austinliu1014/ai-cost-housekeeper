import { NextResponse } from "next/server";
import { jsonError, requireRequestUser } from "@/lib/server/http";
import { getAccountState, listOrders, listPaymentTransactions } from "@/lib/server/store";

export async function GET() {
  try {
    const user = await requireRequestUser();
    const [account, orders, transactions] = await Promise.all([
      getAccountState(user.id),
      listOrders(user),
      listPaymentTransactions(user)
    ]);
    return NextResponse.json({ account, orders, transactions });
  } catch (error) {
    return jsonError(error, 401);
  }
}
