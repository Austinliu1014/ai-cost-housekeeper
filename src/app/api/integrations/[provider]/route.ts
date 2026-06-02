import { NextResponse } from "next/server";
import { jsonError, requireRequestUser } from "@/lib/server/http";

interface RouteContext {
  params: Promise<{ provider: string }>;
}

const supported = [
  "openai",
  "claude",
  "gemini",
  "openrouter",
  "siliconflow",
  "302-ai",
  "deepseek",
  "qwen",
  "tongyi",
  "kimi",
  "moonshot",
  "zhipu",
  "glm",
  "doubao",
  "volcengine-ark",
  "baidu-wenxin",
  "tencent-hunyuan",
  "iflytek-spark",
  "minimax",
  "baichuan",
  "yi",
  "stepfun",
  "sensenova",
  "modelscope"
];

export async function GET(_request: Request, context: RouteContext) {
  try {
    await requireRequestUser();
    const { provider } = await context.params;
    return NextResponse.json({
      provider,
      supported: supported.includes(provider),
      status: "reserved",
      message: "已预留国内外大模型 API 用量同步入口。后续接入时应使用加密密钥存储和最小权限调用。",
      supportedProviders: supported
    });
  } catch (error) {
    return jsonError(error, 401);
  }
}
