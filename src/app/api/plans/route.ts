import { NextResponse } from "next/server";
import { listPlans } from "@/lib/server/store";

export async function GET() {
  return NextResponse.json({ plans: await listPlans() });
}
