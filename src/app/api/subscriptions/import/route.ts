import { NextResponse } from "next/server";
import { csvToSubscriptions } from "@/lib/csv";
import { jsonError, requireRequestUser } from "@/lib/server/http";
import { importSubscriptions } from "@/lib/server/store";

export async function POST(request: Request) {
  try {
    const user = await requireRequestUser();
    const body = await request.json();
    const inputs = typeof body.csv === "string" ? csvToSubscriptions(body.csv) : body.subscriptions ?? [];
    const subscriptions = await importSubscriptions(user.id, inputs);
    return NextResponse.json({ subscriptions, count: subscriptions.length });
  } catch (error) {
    return jsonError(error, error instanceof Error && error.message === "FREE_TOOL_LIMIT_REACHED" ? 402 : 400);
  }
}
