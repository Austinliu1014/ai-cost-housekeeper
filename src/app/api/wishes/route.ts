import { NextResponse } from "next/server";
import { jsonError, requireRequestUser } from "@/lib/server/http";
import { createWish, listWishes } from "@/lib/server/store";

export async function GET() {
  try {
    await requireRequestUser();
    return NextResponse.json({ wishes: await listWishes() });
  } catch (error) {
    return jsonError(error, 401);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRequestUser();
    const wish = await createWish(user, await request.json());
    return NextResponse.json({ wish }, { status: 201 });
  } catch (error) {
    return jsonError(error, 400);
  }
}
