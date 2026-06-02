import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function uid(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 9)}`;
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function monthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function daysUntil(date: string) {
  if (!date) return Number.POSITIVE_INFINITY;
  const end = new Date(`${date}T23:59:59`).getTime();
  const start = new Date().setHours(0, 0, 0, 0);
  return Math.ceil((end - start) / 86_400_000);
}

export function formatMoney(value: number, currency = "CNY") {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "JPY" ? 0 : 2
  }).format(safe);
}

export function formatCompact(value: number) {
  return new Intl.NumberFormat("zh-CN", {
    notation: "compact",
    maximumFractionDigits: 1
  }).format(value || 0);
}
