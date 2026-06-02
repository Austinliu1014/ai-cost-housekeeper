import { NextResponse } from "next/server";
import { jsonError, requireRequestUser } from "@/lib/server/http";
import { getOrderDetails } from "@/lib/server/store";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireRequestUser();
    const { id } = await context.params;
    const result = await getOrderDetails(user, id);
    return NextResponse.json(result);
  } catch (error) {
    return jsonError(error, 404);
  }
}
