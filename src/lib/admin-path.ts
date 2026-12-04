/**
 * The administration app is served from a private, server-only path.
 *
 * The value comes from ADMIN_ACCESS_PATH and is never exposed through a
 * NEXT_PUBLIC variable or the public storefront. Internally the app still lives
 * at /admin; middleware rewrites the private path onto it and /admin is blocked.
 */
const RESERVED_PREFIXES = [
  "/admin",
  "/api",
  "/auth",
  "/account",
  "/checkout",
  "/cart",
  "/shop",
  "/product",
  "/category",
  "/collections",
  "/journal",
  "/pages",
  "/order",
  "/_next",
  "/images",
  "/uploads",
  "/manifest.webmanifest",
  "/sitemap.xml",
  "/robots.txt",
];

const PATH_PATTERN = /^\/[a-zA-Z0-9._~-]+(?:\/[a-zA-Z0-9._~-]+)*$/;
const FALLBACK_PATH = "/control-room-unconfigured";

export function normalizeAdminPath(raw: string | null | undefined): string | null {
  const value = (raw ?? "").trim();
  if (!value) return null;
  const prefixed = value.startsWith("/") ? value : `/${value}`;
  const normalized = prefixed.replace(/\/+$/, "");
  if (!PATH_PATTERN.test(normalized)) return null;
  if (normalized.split("/").some((segment) => segment === "." || segment === "..")) return null;
  if (RESERVED_PREFIXES.some((prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`))) return null;
  return normalized;
}

export function getAdminBasePath(): string {
  const configured = normalizeAdminPath(process.env.ADMIN_ACCESS_PATH);
  if (configured) return configured;

  // In production the admin surface must never fall back to /admin.
  if (process.env.NODE_ENV === "production") return FALLBACK_PATH;

  // Local development convenience only. Real deployments set ADMIN_ACCESS_PATH.
  return "/admin";
}

export function isAdminPathConfigured(): boolean {
  return normalizeAdminPath(process.env.ADMIN_ACCESS_PATH) !== null;
}

export function adminPath(path = ""): string {
  const base = getAdminBasePath();
  if (!path) return base;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export function adminInternalPath(path = ""): string {
  if (!path) return "/admin";
  return `/admin${path.startsWith("/") ? path : `/${path}`}`;
}
