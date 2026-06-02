"use client";

import { Download, X } from "lucide-react";
import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const dismissedKey = "ai-cost-pwa-dismissed-at";
const sevenDays = 7 * 24 * 60 * 60 * 1000;

export function AddToHomeScreenBanner() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    const dismissedAt = Number(window.localStorage.getItem(dismissedKey) || 0);
    if (Date.now() - dismissedAt < sevenDays) return;

    const ua = window.navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua);
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone;
    setIos(isIos && !standalone);
    if (isIos && !standalone) setVisible(true);

    function onBeforeInstallPrompt(event: Event) {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
      setVisible(true);
    }

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
  }, []);

  if (!visible) return null;

  function dismiss() {
    window.localStorage.setItem(dismissedKey, String(Date.now()));
    setVisible(false);
  }

  async function install() {
    if (!promptEvent) return;
    await promptEvent.prompt();
    await promptEvent.userChoice.catch(() => undefined);
    dismiss();
  }

  return (
    <div className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-3xl rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4 shadow-soft backdrop-blur-xl">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-signal-blue/10 text-signal-blue">
          <Download className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-semibold">安装 AI 成本管家</div>
          <div className="mt-1 text-sm leading-6 text-[var(--muted)]">
            {ios ? "在 iOS Safari 中点击分享按钮，然后选择“添加到主屏幕”。" : "安装为桌面或手机 PWA，之后可以像应用一样打开。"}
          </div>
          {!ios && (
            <button onClick={install} className="btn-primary mt-3">
              安装应用
            </button>
          )}
        </div>
        <button onClick={dismiss} aria-label="关闭安装提示" className="text-[var(--muted)]">
          <X className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
