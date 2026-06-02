import { subscriptionsToCsv } from "@/lib/csv";
import { jsonError, requireRequestUser } from "@/lib/server/http";
import { assertFeature, listSubscriptions } from "@/lib/server/store";

export async function GET() {
  try {
    const user = await requireRequestUser();
    await assertFeature(user.id, "export");
    const csv = subscriptionsToCsv(await listSubscriptions(user.id));
    return new Response(csv, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="ai-cost-subscriptions.csv"`
      }
    });
  } catch (error) {
    return jsonError(error, error instanceof Error && error.message === "FEATURE_REQUIRES_UPGRADE" ? 402 : 401);
  }
}
