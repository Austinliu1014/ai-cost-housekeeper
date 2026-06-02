import { NextResponse } from "next/server";
import { jsonError, requireRequestUser } from "@/lib/server/http";
import { toggleWishLike } from "@/lib/server/store";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_request: Request, context: RouteContext) {
  try {
    const user = await requireRequestUser();
    const { id } = await context.params;
    const wish = await toggleWishLike(user.id, id);
    return NextResponse.json({ wish });
  } catch (error) {
    return jsonError(error, 400);
  }
}
