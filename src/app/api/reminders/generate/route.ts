import { NextResponse } from "next/server";
import { jsonError, requireRequestUser } from "@/lib/server/http";
import { generateDueReminders } from "@/lib/server/store";

export async function POST() {
  try {
    const user = await requireRequestUser();
    const reminders = await generateDueReminders(user.id);
    return NextResponse.json({ reminders });
  } catch (error) {
    return jsonError(error, 400);
  }
}
