import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LockKeyhole, ShieldCheck, Sparkles } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { adminPath } from "@/lib/admin-path";
import { isTotpEnabled } from "@/lib/totp";
import { Wordmark } from "@/components/brand/wordmark";
import { AdminLoginForm } from "@/components/auth/auth-forms";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ورود مدیر",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const user = await getSessionUser();
  if (user?.role === "ADMIN") redirect(adminPath(""));

  return (
    <div className="flex min-h-[100svh] items-center justify-center bg-paper px-4 py-12">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-[28px] panel shadow-[var(--shadow-float)] lg:grid-cols-[0.95fr_1.05fr]">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-ink p-10 text-paper lg:flex">
          <div className="relative">
            <Wordmark size="sm" tone="inverse" />
            <h1 className="mt-10 font-display text-3xl leading-snug text-paper">مرکز مدیریت آذین</h1>
            <p className="mt-4 max-w-xs text-sm leading-7 text-paper/65">
              محصولات، موجودی، کمپین‌ها و سفارش‌ها در یک فضای کاری آرام و روشن.
            </p>
          </div>
          <ul className="relative mt-10 space-y-4 text-sm text-paper/75">
            <li className="flex items-center gap-3"><Sparkles className="h-4 w-4 text-accent-2" /> قیمت‌گذاری و کمپین‌های سروری</li>
            <li className="flex items-center gap-3"><ShieldCheck className="h-4 w-4 text-accent-2" /> نشست امن و کنترل نقش مدیر</li>
            <li className="flex items-center gap-3"><LockKeyhole className="h-4 w-4 text-accent-2" /> ورود از مسیر خصوصی و پنهان</li>
          </ul>
          <p className="relative mt-10 text-[11px] leading-6 text-paper/40">
            این مسیر خصوصی است. نشانی مدیریت را در جایی عمومی منتشر نکنید.
          </p>
        </aside>

        <div className="p-7 sm:p-10">
          <div className="flex items-center justify-between gap-4 lg:hidden">
            <Wordmark size="sm" />
            <Link href="/" className="text-xs text-muted underline underline-offset-4 hover:text-ink">بازگشت به فروشگاه</Link>
          </div>
          <div className="mt-6 lg:mt-0">
            <h1 className="mt-3 text-3xl">ورود به پنل</h1>
            <p className="mt-2 text-sm text-ink-2">این بخش فقط برای نقش مدیر فعال است.</p>
          </div>
          <div className="mt-8">
            <AdminLoginForm requiresTotp={isTotpEnabled()} />
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-4 text-[11px] text-muted">
            <span>نشست‌ها با کوکی امن و هش‌شده نگهداری می‌شوند.</span>
            <Link href="/" className="underline underline-offset-4 hover:text-ink">فروشگاه</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
