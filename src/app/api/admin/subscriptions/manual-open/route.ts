import { NextResponse } from "next/server";
import { jsonError, requireRequestUser } from "@/lib/server/http";
import { manualOpenSubscription } from "@/lib/server/store";

export async function POST(request: Request) {
  try {
    const user = await requireRequestUser();
    const body = await request.json();
    const subscription = await manualOpenSubscription(user, {
      userId: body.userId ?? "",
      planId: body.planId ?? "",
      startAt: body.startAt ?? "",
      endAt: body.endAt ?? "",
      note: body.note ?? ""
    });
    return NextResponse.json({ subscription });
  } catch (error) {
    return jsonError(error, 400);
  }
}
