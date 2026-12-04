import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { SITE_URL } from "@/lib/constants";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Only allow same-site relative paths after login. */
export function safeNextPath(value: FormDataEntryValue | string | null | undefined, fallback = "/account"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  return value;
}

export function absoluteUrl(path = "/"): string {
  const base = SITE_URL.replace(/\/$/, "");
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export function range(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index + 1);
}

export function adminPath(path = ""): string {
  return `/admin${path}`;
}

export function orderStatusIsFinal(status: string): boolean {
  return status === "CANCELLED" || status === "REFUNDED" || status === "DELIVERED";
}
