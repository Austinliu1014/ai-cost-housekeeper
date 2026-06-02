import { subscriptionTemplateCsv } from "@/lib/csv";
import { jsonError, requireRequestUser } from "@/lib/server/http";

export async function GET() {
  try {
    await requireRequestUser();
    return new Response(subscriptionTemplateCsv(), {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="ai-cost-import-template.csv"`
      }
    });
  } catch (error) {
    return jsonError(error, 401);
  }
}
