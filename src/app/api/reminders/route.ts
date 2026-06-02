import { NextResponse } from "next/server";
import { buildReminders } from "@/lib/reminders";
import { jsonError, requireRequestUser } from "@/lib/server/http";
import { getSettings, listSubscriptions } from "@/lib/server/store";

export async function GET() {
  try {
    const user = await requireRequestUser();
    const [subscriptions, settings] = await Promise.all([
      listSubscriptions(user.id),
      getSettings(user.id)
    ]);
    return NextResponse.json({
      reminders: buildReminders(subscriptions, settings)
    });
  } catch (error) {
    return jsonError(error, 401);
  }
}
