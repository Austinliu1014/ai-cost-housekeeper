import type { Metadata, Viewport } from "next";
import { AddToHomeScreenBanner } from "@/components/add-to-home-screen-banner";
import { PwaRegister } from "@/components/pwa-register";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI 成本管家",
  description: "管理 AI 大模型订阅、API 充值、Token 消耗和到期提醒的专业看板。",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "AI 成本管家",
    statusBarStyle: "black-translucent"
  }
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f8fa" },
    { media: "(prefers-color-scheme: dark)", color: "#111620" }
  ],
  width: "device-width",
  initialScale: 1
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const devPwaCleanup =
    process.env.NODE_ENV !== "production"
      ? `
(function () {
  if (!("serviceWorker" in navigator)) return;
  var marker = "ai-cost-dev-cache-cleaned";
  Promise.all([
    navigator.serviceWorker.getRegistrations().then(function (registrations) {
      return Promise.all(registrations.map(function (registration) { return registration.unregister(); }));
    }),
    window.caches && caches.keys
      ? caches.keys().then(function (keys) {
          return Promise.all(keys.filter(function (key) { return key.indexOf("ai-cost-housekeeper") === 0; }).map(function (key) { return caches.delete(key); }));
        })
      : Promise.resolve([])
  ]).then(function (results) {
    var removedServiceWorkers = results[0] && results[0].some(Boolean);
    var removedCaches = results[1] && results[1].some(Boolean);
    if ((removedServiceWorkers || removedCaches) && sessionStorage.getItem(marker) !== "1") {
      sessionStorage.setItem(marker, "1");
      window.location.reload();
    }
  }).catch(function () {});
})();
`
      : "";

  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body suppressHydrationWarning>
        {devPwaCleanup && <script dangerouslySetInnerHTML={{ __html: devPwaCleanup }} />}
        {children}
        <SiteFooter />
        <AddToHomeScreenBanner />
        <PwaRegister />
      </body>
    </html>
  );
}
