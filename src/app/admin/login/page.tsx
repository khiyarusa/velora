import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { Wordmark } from "@/components/brand/wordmark";
import { AdminLoginForm } from "@/components/auth/auth-forms";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ورود مدیر",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const user = await getSessionUser();
  if (user?.role === "ADMIN") redirect("/admin");

  return (
    <div className="flex min-h-[100svh] items-center justify-center bg-paper px-4 py-12">
      <div className="w-full max-w-md border border-rule bg-card p-7 sm:p-9">
        <div className="flex items-center justify-between gap-4">
          <Wordmark size="sm" />
          <Link href="/" className="text-xs text-muted underline underline-offset-4 hover:text-ink">بازگشت به فروشگاه</Link>
        </div>
        <h1 className="mt-8 text-3xl">پنل مدیریت</h1>
        <p className="mt-2 text-sm text-ink-2">این بخش فقط برای نقش مدیر فعال است.</p>
        <div className="mt-7">
          <AdminLoginForm />
        </div>
        <p className="mt-6 border-t border-rule pt-4 text-[11px] leading-6 text-muted">
          اطلاعات ورود نمایشی در فایل README پروژه آمده است. رمزهای عبور به‌صورت هش ذخیره می‌شوند.
        </p>
      </div>
    </div>
  );
}
