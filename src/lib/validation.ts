import { DealReport } from "./types";

export const ALLOWED_REPORT_REASONS: ReadonlyArray<DealReport["reason"]> = [
  "Expired",
  "Price Changed",
  "Out of Stock",
  "Broken Link",
];

const PRIVATE_HOST_PATTERN =
  /^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|::1|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|169\.254\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)$/i;

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    if (PRIVATE_HOST_PATTERN.test(u.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/[\s\-+()]/g, "");
  return /^\d{10,15}$/.test(digits);
}

export function isValidInstallId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{8,80}$/.test(id);
}

export function isValidReportReason(v: unknown): v is DealReport["reason"] {
  return (
    typeof v === "string" &&
    ALLOWED_REPORT_REASONS.includes(v as DealReport["reason"])
  );
}
