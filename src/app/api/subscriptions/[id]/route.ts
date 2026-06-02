import { NextResponse } from "next/server";
import { jsonError, requireRequestUser } from "@/lib/server/http";
import { deleteSubscription, listSubscriptions, updateSubscription } from "@/lib/server/store";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireRequestUser();
    const { id } = await context.params;
    const subscription = (await listSubscriptions(user.id)).find((item) => item.id === id);
    if (!subscription) throw new Error("订阅不存在。");
    return NextResponse.json({ subscription });
  } catch (error) {
    return jsonError(error, 404);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await requireRequestUser();
    const { id } = await context.params;
    const subscription = await updateSubscription(user.id, id, await request.json());
    return NextResponse.json({ subscription });
  } catch (error) {
    return jsonError(error, 400);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await requireRequestUser();
    const { id } = await context.params;
    await deleteSubscription(user.id, id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error, 400);
  }
}
