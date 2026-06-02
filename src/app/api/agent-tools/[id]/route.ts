import { NextResponse } from "next/server";
import { jsonError, requireRequestUser } from "@/lib/server/http";
import { deleteAgentTool, getAgentTool, updateAgentTool } from "@/lib/server/store";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireRequestUser();
    const { id } = await context.params;
    return NextResponse.json(await getAgentTool(user, id));
  } catch (error) {
    return jsonError(error, 404);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await requireRequestUser();
    const { id } = await context.params;
    const agentTool = await updateAgentTool(user, id, await request.json());
    return NextResponse.json({ agentTool });
  } catch (error) {
    return jsonError(error, 400);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await requireRequestUser();
    const { id } = await context.params;
    await deleteAgentTool(user, id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error, 400);
  }
}
