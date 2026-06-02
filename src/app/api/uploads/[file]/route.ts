import path from "node:path";
import { jsonError, requireRequestUser } from "@/lib/server/http";
import { canViewUploadFile } from "@/lib/server/store";
import { contentTypeForFile, readUpload, uploadExists } from "@/lib/server/storage";

interface RouteContext {
  params: Promise<{ file: string }>;
}

function purposeForFile(file: string) {
  if (file.startsWith("payment_proof_")) return "payment_proof" as const;
  if (file.startsWith("avatar_")) return "avatar" as const;
  return "invoice" as const;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireRequestUser();
    const { file } = await context.params;
    const safeName = path.basename(file);
    if (safeName !== file) throw new Error("文件名无效。");
    if (!(await canViewUploadFile(user, safeName))) throw new Error("无权查看该付款凭证。");

    const { data, contentType } = await readUpload(safeName, purposeForFile(safeName));

    return new Response(data, {
      headers: {
        "content-type": contentType,
        "cache-control": "private, max-age=3600"
      }
    });
  } catch (error) {
    return jsonError(error, 404);
  }
}

export async function HEAD(_request: Request, context: RouteContext) {
  try {
    const user = await requireRequestUser();
    const { file } = await context.params;
    const safeName = path.basename(file);
    if (safeName !== file) throw new Error("文件名无效。");
    if (!(await canViewUploadFile(user, safeName))) throw new Error("无权查看该付款凭证。");

    if (!(await uploadExists(safeName, purposeForFile(safeName)))) {
      throw new Error("文件不存在。");
    }
    const contentType = contentTypeForFile(safeName);

    return new Response(null, {
      headers: {
        "content-type": contentType,
        "cache-control": "private, max-age=3600"
      }
    });
  } catch (error) {
    return jsonError(error, 404);
  }
}
