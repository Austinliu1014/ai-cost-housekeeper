import type { PlatformType } from "@/lib/types";

export interface AICompanyOption {
  name: string;
  logo: string;
  platformTypes: PlatformType[];
  website?: string;
}

export interface CatalogOption {
  name: string;
  logo: string;
  group: string;
  website?: string;
}

export const aiCompanyCatalog: AICompanyOption[] = [
  { name: "OpenAI", logo: "OA", platformTypes: ["通用大模型", "API 平台"], website: "https://openai.com" },
  { name: "Anthropic", logo: "AN", platformTypes: ["通用大模型", "API 平台"], website: "https://claude.ai" },
  { name: "Google", logo: "GG", platformTypes: ["通用大模型", "API 平台", "自动化工具"], website: "https://gemini.google.com" },
  { name: "xAI", logo: "XA", platformTypes: ["通用大模型", "API 平台"], website: "https://x.ai" },
  { name: "Perplexity", logo: "PX", platformTypes: ["通用大模型", "API 平台"], website: "https://www.perplexity.ai" },
  { name: "Mistral AI", logo: "MS", platformTypes: ["通用大模型", "API 平台"], website: "https://mistral.ai" },
  { name: "Meta", logo: "ME", platformTypes: ["通用大模型", "API 平台"], website: "https://ai.meta.com" },
  { name: "DeepSeek", logo: "DS", platformTypes: ["通用大模型", "API 平台"], website: "https://www.deepseek.com" },
  { name: "阿里云", logo: "AL", platformTypes: ["通用大模型", "API 平台", "自动化工具"], website: "https://tongyi.aliyun.com" },
  { name: "月之暗面", logo: "KM", platformTypes: ["通用大模型", "API 平台"], website: "https://kimi.moonshot.cn" },
  { name: "智谱 AI", logo: "GL", platformTypes: ["通用大模型", "API 平台"], website: "https://chatglm.cn" },
  { name: "字节跳动", logo: "DB", platformTypes: ["通用大模型", "API 平台", "自动化工具"], website: "https://www.volcengine.com/product/ark" },
  { name: "百度", logo: "BD", platformTypes: ["通用大模型", "API 平台", "自动化工具"], website: "https://yiyan.baidu.com" },
  { name: "腾讯", logo: "TX", platformTypes: ["通用大模型", "API 平台", "自动化工具"], website: "https://hunyuan.tencent.com" },
  { name: "科大讯飞", logo: "XF", platformTypes: ["通用大模型", "API 平台"], website: "https://xinghuo.xfyun.cn" },
  { name: "MiniMax", logo: "MM", platformTypes: ["通用大模型", "API 平台"], website: "https://www.minimaxi.com" },
  { name: "百川智能", logo: "BC", platformTypes: ["通用大模型", "API 平台"], website: "https://www.baichuan-ai.com" },
  { name: "零一万物", logo: "YI", platformTypes: ["通用大模型", "API 平台"], website: "https://www.lingyiwanwu.com" },
  { name: "阶跃星辰", logo: "SF", platformTypes: ["通用大模型", "API 平台"], website: "https://www.stepfun.com" },
  { name: "商汤科技", logo: "ST", platformTypes: ["通用大模型", "API 平台", "AI 绘图", "AI 视频"], website: "https://www.sensetime.com" },
  { name: "硅基流动", logo: "SF", platformTypes: ["API 平台", "中转站"], website: "https://siliconflow.cn" },
  { name: "OpenRouter", logo: "OR", platformTypes: ["API 平台", "中转站"], website: "https://openrouter.ai" },
  { name: "302.AI", logo: "302", platformTypes: ["API 平台", "中转站"], website: "https://302.ai" },
  { name: "ModelScope", logo: "MD", platformTypes: ["API 平台", "自动化工具"], website: "https://www.modelscope.cn" },
  { name: "Hugging Face", logo: "HF", platformTypes: ["API 平台", "自动化工具"], website: "https://huggingface.co" },
  { name: "Midjourney", logo: "MJ", platformTypes: ["AI 绘图"], website: "https://www.midjourney.com" },
  { name: "Stability AI", logo: "SD", platformTypes: ["AI 绘图", "API 平台"], website: "https://stability.ai" },
  { name: "Runway", logo: "RW", platformTypes: ["AI 视频"], website: "https://runwayml.com" },
  { name: "Pika", logo: "PK", platformTypes: ["AI 视频"], website: "https://pika.art" },
  { name: "HeyGen", logo: "HG", platformTypes: ["AI 视频", "AI 音频"], website: "https://www.heygen.com" },
  { name: "ElevenLabs", logo: "EL", platformTypes: ["AI 音频", "API 平台"], website: "https://elevenlabs.io" },
  { name: "Cursor", logo: "CU", platformTypes: ["AI 编程"], website: "https://cursor.com" },
  { name: "GitHub", logo: "GH", platformTypes: ["AI 编程"], website: "https://github.com/features/copilot" },
  { name: "Windsurf", logo: "WS", platformTypes: ["AI 编程"], website: "https://windsurf.com" },
  { name: "Replit", logo: "RP", platformTypes: ["AI 编程", "自动化工具"], website: "https://replit.com" },
  { name: "Zapier", logo: "ZP", platformTypes: ["自动化工具"], website: "https://zapier.com" },
  { name: "Make", logo: "MK", platformTypes: ["自动化工具"], website: "https://www.make.com" },
  { name: "Dify", logo: "DF", platformTypes: ["自动化工具", "API 平台"], website: "https://dify.ai" },
  { name: "其他", logo: "+", platformTypes: ["通用大模型", "API 平台", "AI 编程", "AI 绘图", "AI 视频", "AI 音频", "自动化工具", "中转站", "自定义"] }
];

export const planCatalog = [
  "Free",
  "Go",
  "Plus",
  "Advanced",
  "Pro",
  "Business",
  "Coding Plan",
  "API 按量计费",
  "Team",
  "Enterprise",
  "其他"
] as const;

export const usagePlatformCatalog: CatalogOption[] = [
  { name: "OpenClaw", logo: "OC", group: "AI 编程应用" },
  { name: "Claude Code", logo: "CC", group: "AI 编程应用" },
  { name: "Codex", logo: "CX", group: "AI 编程应用" },
  { name: "ChatGPT", logo: "CG", group: "通用对话" },
  { name: "Claude.ai", logo: "CA", group: "通用对话" },
  { name: "Gemini", logo: "GM", group: "通用对话" },
  { name: "Perplexity", logo: "PX", group: "搜索研究" },
  { name: "Poe", logo: "PO", group: "聚合对话" },
  { name: "Chatbox", logo: "CB", group: "本地客户端" },
  { name: "Cherry Studio", logo: "CS", group: "本地客户端" },
  { name: "LobeChat", logo: "LC", group: "本地客户端" },
  { name: "Alice", logo: "AL", group: "桌面 AI" },
  { name: "WorkBuddy", logo: "WB", group: "桌面 AI" },
  { name: "网易龙虾 / LobsterAI", logo: "LX", group: "桌面 AI" },
  { name: "Cursor", logo: "CU", group: "AI 编程应用" },
  { name: "Windsurf", logo: "WS", group: "AI 编程应用" },
  { name: "TRAE", logo: "TR", group: "AI 编程应用" },
  { name: "CodeBuddy", logo: "CB", group: "AI 编程应用" },
  { name: "Cline", logo: "CL", group: "AI 编程应用" },
  { name: "Roo Code", logo: "RC", group: "AI 编程应用" },
  { name: "Continue", logo: "CT", group: "AI 编程应用" },
  { name: "GitHub Copilot", logo: "GH", group: "AI 编程应用" },
  { name: "Devin", logo: "DV", group: "AI 工程师" },
  { name: "VS Code", logo: "VS", group: "IDE" },
  { name: "JetBrains AI", logo: "JB", group: "IDE" },
  { name: "Replit", logo: "RP", group: "云端 IDE" },
  { name: "Lovable", logo: "LV", group: "应用生成" },
  { name: "Bolt.new", logo: "BT", group: "应用生成" },
  { name: "v0", logo: "V0", group: "应用生成" },
  { name: "Dify", logo: "DF", group: "智能体平台" },
  { name: "Coze / 扣子", logo: "CZ", group: "智能体平台" },
  { name: "n8n", logo: "N8", group: "自动化" },
  { name: "Zapier", logo: "ZP", group: "自动化" },
  { name: "Make", logo: "MK", group: "自动化" },
  { name: "Notion AI", logo: "NO", group: "办公知识库" },
  { name: "飞书智能伙伴", logo: "FS", group: "办公知识库" },
  { name: "Microsoft Copilot", logo: "MS", group: "办公知识库" },
  { name: "其他", logo: "+", group: "自定义" }
];

export function findCompany(name?: string) {
  return aiCompanyCatalog.find((item) => item.name === name);
}

export function companyMatchesPlatformType(company: AICompanyOption | undefined, platformType: PlatformType) {
  return Boolean(company?.platformTypes.includes(platformType));
}

export function companiesForPlatformType(platformType: PlatformType) {
  return aiCompanyCatalog.filter((item) => item.platformTypes.includes(platformType));
}
