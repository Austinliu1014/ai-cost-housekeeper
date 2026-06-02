import { promises as fs } from "node:fs";
import path from "node:path";

const dataDir = process.env.AI_COST_DATA_DIR || path.join(process.cwd(), ".data");
export const uploadDir = path.join(dataDir, "uploads");

export type UploadPurpose = "payment_proof" | "invoice" | "avatar" | "general";

const contentTypes: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".heic": "image/heic",
  ".pdf": "application/pdf"
};

function supabaseUrl() {
  return process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "") ?? "";
}

function supabaseStorageEnabled() {
  return (
    process.env.DEPLOY_MODE === "saas" &&
    process.env.STORAGE_PROVIDER !== "local" &&
    Boolean(supabaseUrl() && process.env.SUPABASE_SERVICE_ROLE_KEY)
  );
}

function serviceHeaders(extra?: HeadersInit) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("缺少 SUPABASE_SERVICE_ROLE_KEY，无法访问 Supabase Storage。");
  return {
    apikey: key,
    authorization: `Bearer ${key}`,
    ...extra
  };
}

export function bucketForPurpose(purpose: UploadPurpose) {
  if (purpose === "payment_proof") return process.env.STORAGE_BUCKET_PAYMENT_PROOFS || "payment-proofs";
  if (purpose === "invoice") return process.env.STORAGE_BUCKET_INVOICES || "invoices";
  if (purpose === "avatar") return process.env.STORAGE_BUCKET_AVATARS || "avatars";
  return process.env.STORAGE_BUCKET_INVOICES || "invoices";
}

export function contentTypeForFile(fileName: string) {
  return contentTypes[path.extname(fileName).toLowerCase()] ?? "application/octet-stream";
}

export async function saveUpload(fileName: string, bytes: Buffer, type: string, purpose: UploadPurpose) {
  if (supabaseStorageEnabled()) {
    const bucket = bucketForPurpose(purpose);
    const body = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    const response = await fetch(
      `${supabaseUrl()}/storage/v1/object/${encodeURIComponent(bucket)}/${encodeURIComponent(fileName)}`,
      {
        method: "POST",
        headers: serviceHeaders({
          "content-type": type || contentTypeForFile(fileName),
          "x-upsert": "false"
        }),
        body
      }
    );
    if (!response.ok) {
      throw new Error(`Supabase Storage 上传失败：${response.status} ${await response.text()}`);
    }
    return {
      provider: "supabase",
      bucket,
      storedName: fileName,
      url: `/api/uploads/${fileName}`
    };
  }

  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(path.join(uploadDir, fileName), bytes);
  return {
    provider: "local",
    bucket: "",
    storedName: fileName,
    url: `/api/uploads/${fileName}`
  };
}

export async function readUpload(fileName: string, purpose: UploadPurpose = "payment_proof") {
  if (supabaseStorageEnabled()) {
    const bucket = bucketForPurpose(purpose);
    const response = await fetch(
      `${supabaseUrl()}/storage/v1/object/${encodeURIComponent(bucket)}/${encodeURIComponent(fileName)}`,
      {
        headers: serviceHeaders(),
        cache: "no-store"
      }
    );
    if (!response.ok) {
      throw new Error(`Supabase Storage 读取失败：${response.status}`);
    }
    return {
      data: Buffer.from(await response.arrayBuffer()),
      contentType: response.headers.get("content-type") ?? contentTypeForFile(fileName)
    };
  }

  return {
    data: await fs.readFile(path.join(uploadDir, fileName)),
    contentType: contentTypeForFile(fileName)
  };
}

export async function uploadExists(fileName: string, purpose: UploadPurpose = "payment_proof") {
  try {
    await readUpload(fileName, purpose);
    return true;
  } catch {
    return false;
  }
}
