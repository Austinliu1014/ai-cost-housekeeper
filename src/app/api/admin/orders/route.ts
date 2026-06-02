import { NextResponse } from "next/server";
import { jsonError, requireRequestUser } from "@/lib/server/http";
import { listOrders, listPlans, listUsersForAdmin } from "@/lib/server/store";

export async function GET(request: Request) {
  try {
    const user = await requireRequestUser();
    const status = new URL(request.url).searchParams.get("status") ?? "all";
    const [orders, plans, users] = await Promise.all([
      listOrders(user, "admin", status as never),
      listPlans(),
      listUsersForAdmin(user)
    ]);
    return NextResponse.json({ orders, plans, users });
  } catch (error) {
    return jsonError(error, 403);
  }
}
