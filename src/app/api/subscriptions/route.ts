import { NextResponse } from "next/server";
import { jsonError, requireRequestUser } from "@/lib/server/http";
import { createSubscription, getSettings, listSubscriptions, updateSettings } from "@/lib/server/store";

export async function GET() {
  try {
    const user = await requireRequestUser();
    const [subscriptions, settings] = await Promise.all([
      listSubscriptions(user.id),
      getSettings(user.id)
    ]);
    return NextResponse.json({ subscriptions, settings });
  } catch (error) {
    return jsonError(error, 401);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRequestUser();
    const body = await request.json();
    if (body.settings) {
      const settings = await updateSettings(user.id, body.settings);
      return NextResponse.json({ settings });
    }
    const subscription = await createSubscription(user.id, body);
    return NextResponse.json({ subscription }, { status: 201 });
  } catch (error) {
    return jsonError(error, error instanceof Error && error.message === "FREE_TOOL_LIMIT_REACHED" ? 402 : 400);
  }
}
