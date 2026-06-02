import path from "node:path";
import { NextResponse } from "next/server";
import { uid } from "@/lib/utils";
import { jsonError, requireRequestUser } from "@/lib/server/http";
import { saveUpload, type UploadPurpose } from "@/lib/server/storage";

const allowedTypes = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/heic",
  "application/pdf"
]);
const paymentProofTypes = new Set(["image/png", "image/jpeg", "image/webp"]);

function safeExtension(name: string, type: string) {
  const ext = path.extname(name).toLowerCase();
  if ([".png", ".jpg", ".jpeg", ".webp", ".heic", ".pdf"].includes(ext)) return ext;
  if (type === "image/png") return ".png";
  if (type === "image/jpeg") return ".jpg";
  if (type === "image/webp") return ".webp";
  if (type === "image/heic") return ".heic";
  if (type === "application/pdf") return ".pdf";
  return ".bin";
}

export async function POST(request: Request) {
  try {
    const user = await requireRequestUser();
    const form = await request.formData();
    const file = form.get("file");
    const purpose = String(form.get("purpose") ?? "") as UploadPurpose;

    if (!(file instanceof File)) throw new Error("请选择要上传的账单或发票文件。");
    if (purpose === "payment_proof") {
      if (!paymentProofTypes.has(file.type)) throw new Error("付款截图仅支持 JPG、JPEG、PNG 或 WEBP。");
      if (file.size > 5 * 1024 * 1024) throw new Error("付款截图不能超过 5MB。");
    } else {
      if (!allowedTypes.has(file.type)) throw new Error("仅支持 PNG、JPG、WEBP、HEIC 或 PDF。");
      if (file.size > 8 * 1024 * 1024) throw new Error("文件不能超过 8MB。");
    }

    const extension = safeExtension(file.name, file.type);
    const ownerPart = user.id.replace(/[^a-zA-Z0-9_-]/g, "");
    const storedName =
      purpose === "payment_proof"
        ? `payment_proof_${ownerPart}_${uid("file")}${extension}`
        : purpose === "avatar"
          ? `avatar_${ownerPart}_${uid("avatar")}${extension}`
          : `invoice_${ownerPart}_${uid("invoice")}${extension}`;
    const saved = await saveUpload(storedName, Buffer.from(await file.arrayBuffer()), file.type, purpose || "general");

    return NextResponse.json({
      fileName: file.name,
      storedName: saved.storedName,
      url: saved.url,
      size: file.size,
      type: file.type,
      storageProvider: saved.provider,
      bucket: saved.bucket
    });
  } catch (error) {
    return jsonError(error, 400);
  }
}
