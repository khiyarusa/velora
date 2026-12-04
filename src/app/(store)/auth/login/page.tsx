import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { adminPath } from "@/lib/admin-path";
import { safeNextPath } from "@/lib/utils";
import { Wordmark } from "@/components/brand/wordmark";
import { LoginForm } from "@/components/auth/auth-forms";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ورود",
  robots: { index: false, follow: false },
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await getSessionUser();
  const { next } = await searchParams;
  if (user) redirect(safeNextPath(next, user.role === "ADMIN" ? adminPath("") : "/account"));

  return (
    <div className="container py-10 sm:py-16">
      <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <div className="border border-rule bg-paper-2 p-2 sm:p-3">
          <div className="relative aspect-[4/5] overflow-hidden">
            <Image src="/images/editorial/campaign-glow.jpg" alt="طبیعت بی‌جان محصولات آذین" width={1600} height={2000} sizes="(max-width: 1024px) 100vw, 45vw" className="h-full w-full object-cover" />
          </div>
          <div className="flex items-center justify-between gap-4 px-1 pt-3 text-xs text-muted">
            <span>خانهٔ آذین</span>
            <span>زیبایی، امضای توست.</span>
          </div>
        </div>

        <div className="mx-auto w-full max-w-md">
          <Link href="/" className="inline-block"><Wordmark size="md" /></Link>
          <h1 className="mt-8 text-3xl">ورود به حساب</h1>
          <p className="mt-2 text-sm text-ink-2">سفارش‌ها، نشانی‌ها و علاقه‌مندی‌هایتان در یک جا.</p>
          <div className="mt-8">
            <LoginForm next={next ? safeNextPath(next, "/account") : undefined} />
          </div>
          <p className="mt-6 text-xs leading-6 text-muted">
            با ورود، <Link href="/pages/privacy" className="link">حریم خصوصی</Link> و{" "}
            <Link href="/pages/terms" className="link">شرایط استفاده</Link> را می‌پذیرید.
          </p>
        </div>
      </div>
    </div>
  );
}
