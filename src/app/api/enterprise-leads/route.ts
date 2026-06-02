import { NextResponse } from "next/server";
import { jsonError, requireRequestUser } from "@/lib/server/http";
import { createEnterpriseLead, listEnterpriseLeads, updateEnterpriseLeadStatus } from "@/lib/server/store";

export async function GET() {
  try {
    const user = await requireRequestUser();
    const leads = await listEnterpriseLeads(user);
    return NextResponse.json({ leads });
  } catch (error) {
    return jsonError(error, 403);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (body.id && body.status) {
      const user = await requireRequestUser();
      const lead = await updateEnterpriseLeadStatus(user, body.id, body.status);
      return NextResponse.json({ lead });
    }
    const lead = await createEnterpriseLead(body);
    return NextResponse.json({ lead }, { status: 201 });
  } catch (error) {
    return jsonError(error, 400);
  }
}
