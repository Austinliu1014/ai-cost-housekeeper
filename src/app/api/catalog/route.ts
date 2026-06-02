import { NextResponse } from "next/server";
import { aiCompanyCatalog, planCatalog, usagePlatformCatalog } from "@/lib/catalog";
import { jsonError, requireRequestUser } from "@/lib/server/http";

export async function GET() {
  try {
    await requireRequestUser();
    return NextResponse.json({
      companies: aiCompanyCatalog,
      plans: planCatalog,
      usagePlatforms: usagePlatformCatalog
    });
  } catch (error) {
    return jsonError(error, 401);
  }
}
