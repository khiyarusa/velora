import { normalizeAdminPath } from "@/lib/admin-path";

const DEV_SECRET = "azin-development-session-secret";

export function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim();
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SESSION_SECRET is required in production. Generate one with `openssl rand -hex 32`.");
    }
    return DEV_SECRET;
  }
  if (process.env.NODE_ENV === "production" && (secret.length < 32 || secret === DEV_SECRET)) {
    throw new Error("SESSION_SECRET must be a random string of at least 32 characters in production.");
  }
  return secret;
}

export function validateProductionEnv(): string[] {
  if (process.env.NODE_ENV !== "production") return [];
  const errors: string[] = [];

  if (!process.env.DATABASE_URL?.trim()) errors.push("DATABASE_URL is required.");
  if (!process.env.SESSION_SECRET?.trim() || process.env.SESSION_SECRET.trim().length < 32) {
    errors.push("SESSION_SECRET must be set to at least 32 random characters.");
  }
  if (process.env.SESSION_SECRET?.trim() === DEV_SECRET) {
    errors.push("SESSION_SECRET must not use the development fallback.");
  }
  const adminPath = normalizeAdminPath(process.env.ADMIN_ACCESS_PATH);
  if (!adminPath) {
    errors.push("ADMIN_ACCESS_PATH must be a private, non-reserved path such as /atelier-7f3c9d.");
  } else if (adminPath === "/admin" || adminPath === "/dashboard") {
    errors.push("ADMIN_ACCESS_PATH must not be an obvious public route.");
  }
  if (process.env.ADMIN_TOTP_SECRET && process.env.ADMIN_TOTP_SECRET.trim().length < 16) {
    errors.push("ADMIN_TOTP_SECRET must be a base32 secret of at least 16 characters when enabled.");
  }
  if (process.env.NEXT_PUBLIC_SITE_URL && !/^https?:\/\//.test(process.env.NEXT_PUBLIC_SITE_URL)) {
    errors.push("NEXT_PUBLIC_SITE_URL must be an absolute http(s) URL.");
  }
  return errors;
}

export function assertProductionEnv(): void {
  const errors = validateProductionEnv();
  if (errors.length) {
    throw new Error(`Invalid production environment:\n- ${errors.join("\n- ")}`);
  }
}
