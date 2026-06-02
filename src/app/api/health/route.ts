import { NextResponse } from "next/server";
import { getDeploymentHealth } from "@/lib/server/store";

export async function GET() {
  const health = await getDeploymentHealth();
  return NextResponse.json(health, { status: health.ok ? 200 : 503 });
}
