"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { createSession, destroySession, verifyPassword, hashPassword } from "@/lib/auth";
import { getOrCreateCart } from "@/lib/cart";
import { checkRateLimit, clientKey } from "@/lib/rate-limit";
import { firstError, loginSchema, registerSchema } from "@/lib/validation";
import { safeNextPath } from "@/lib/utils";
import { CART_COOKIE } from "@/lib/constants";
import { adminPath } from "@/lib/admin-path";
import { isTotpEnabled, verifyTotp } from "@/lib/totp";
import { cookies } from "next/headers";

export type AuthState = { error?: string } | null;

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const requestHeaders = await headers();
  const limit = await checkRateLimit(clientKey("login", requestHeaders.get("x-forwarded-for")), 12, 10 * 60 * 1000);
  if (!limit.ok) {
    return { error: `تلاش‌های ورود زیاد بود. ${limit.retryAfter} ثانیه بعد دوباره تلاش کنید.` };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    return { error: "ایمیل یا رمز عبور درست نیست." };
  }
  if (!user.isActive) return { error: "این حساب غیرفعال شده است. با پشتیبانی تماس بگیرید." };

  await createSession(user.id, requestHeaders.get("user-agent"));
  await getOrCreateCart().catch(() => undefined);

  const next = safeNextPath(formData.get("next"), user.role === "ADMIN" ? adminPath("") : "/account");
  revalidatePath("/", "layout");
  redirect(next);
}

export async function adminLoginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const requestHeaders = await headers();
  const limit = await checkRateLimit(clientKey("admin-login", requestHeaders.get("x-forwarded-for")), 8, 15 * 60 * 1000);
  if (!limit.ok) {
    return { error: `تلاش‌های ورود زیاد بود. ${limit.retryAfter} ثانیه بعد دوباره تلاش کنید.` };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    return { error: "ایمیل یا رمز عبور درست نیست." };
  }
  if (user.role !== "ADMIN" || !user.isActive) {
    return { error: "این حساب دسترسی مدیریت ندارد." };
  }

  if (isTotpEnabled()) {
    const secret = process.env.ADMIN_TOTP_SECRET!.trim();
    const code = String(formData.get("totp") ?? "");
    if (!verifyTotp(secret, code)) {
      return { error: "کد تأیید دومرحله‌ای نامعتبر یا منقضی شده است." };
    }
  }

  await createSession(user.id, requestHeaders.get("user-agent"));
  revalidatePath("/admin", "layout");
  redirect(adminPath(""));
}

export async function registerAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const requestHeaders = await headers();
  const limit = await checkRateLimit(clientKey("register", requestHeaders.get("x-forwarded-for")), 6, 30 * 60 * 1000);
  if (!limit.ok) {
    return { error: `ثبت‌نام‌های زیاد از این دستگاه انجام شده است. ${limit.retryAfter} ثانیه بعد دوباره تلاش کنید.` };
  }

  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const exists = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (exists) return { error: "برای این ایمیل قبلاً حساب ساخته شده است." };

  const user = await db.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash: await hashPassword(parsed.data.password),
    },
  });

  await createSession(user.id, requestHeaders.get("user-agent"));
  await getOrCreateCart().catch(() => undefined);
  revalidatePath("/", "layout");
  redirect(safeNextPath(formData.get("next"), "/account"));
}

export async function logoutAction() {
  await destroySession();
  const jar = await cookies();
  jar.delete(CART_COOKIE);
  revalidatePath("/", "layout");
  redirect("/");
}
