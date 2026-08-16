import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getFullName(first: string | null, last: string | null) {
  return [first, last].filter(Boolean).join(" ") || "Unnamed lead";
}

export function getInitials(first: string | null, last: string | null) {
  const f = first?.[0] ?? "";
  const l = last?.[0] ?? "";
  return (f + l).toUpperCase() || "?";
}

export function formatDuration(seconds: number | null | undefined) {
  if (!seconds && seconds !== 0) return "--:--";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export function formatPhoneDisplay(phone: string) {
  const cleaned = phone.replace(/[^\d+]/g, "");
  if (cleaned.startsWith("+45") && cleaned.length === 11) {
    const digits = cleaned.slice(3);
    return `+45 ${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 6)} ${digits.slice(6, 8)}`;
  }
  return phone;
}

// E.164-ish validation: optional +, 8-15 digits total.
const PHONE_RE = /^\+?[1-9]\d{7,14}$/;

export function isValidPhone(raw: string) {
  const cleaned = raw.replace(/[\s().-]/g, "");
  return PHONE_RE.test(cleaned);
}

export function normalizePhone(raw: string, defaultCountryCode = "+45") {
  let cleaned = raw.replace(/[\s().-]/g, "");
  if (!cleaned.startsWith("+")) {
    cleaned = cleaned.replace(/^0+/, "");
    cleaned = `${defaultCountryCode}${cleaned}`;
  }
  return cleaned;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(raw: string) {
  return EMAIL_RE.test(raw.trim());
}

export function relativeTime(iso: string | null | undefined) {
  if (!iso) return "";
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const diffSec = Math.round(diffMs / 1000);
  const diffMin = Math.round(diffSec / 60);
  const diffHr = Math.round(diffMin / 60);
  const diffDay = Math.round(diffHr / 24);

  if (diffSec < 60) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay === 1) return "yesterday";
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function formatDateTime(iso: string | null | undefined) {
  if (!iso) return "--";
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatTime(iso: string | null | undefined) {
  if (!iso) return "--";
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function countryFlagEmoji(countryCode: string) {
  const code = countryCode.trim().toUpperCase();
  if (code.length !== 2) return "🌐";
  const codePoints = [...code].map((c) => 127397 + c.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}

export function formatMoney(amount: string | number | null | undefined, currency = "USD") {
  if (amount === null || amount === undefined) return null;
  const value = typeof amount === "string" ? parseFloat(amount) : amount;
  if (Number.isNaN(value)) return null;
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

export function isToday(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}
