import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { safeNextPath } from "@/lib/utils";
import { Wordmark } from "@/components/brand/wordmark";
import { RegisterForm } from "@/components/auth/auth-forms";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ساخت حساب",
  robots: { index: false, follow: false },
};

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await getSessionUser();
  const { next } = await searchParams;
  if (user) redirect(safeNextPath(next, "/account"));

  return (
    <div className="container py-10 sm:py-16">
      <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <div className="border border-rule bg-paper-2 p-2 sm:p-3">
          <div className="relative aspect-[4/5] overflow-hidden">
            <Image src="/images/editorial/rose.jpg" alt="گل رز وحشی" width={1800} height={2250} sizes="(max-width: 1024px) 100vw, 45vw" className="h-full w-full object-cover" />
          </div>
          <div className="flex items-center justify-between gap-4 px-1 pt-3 text-xs text-muted">
            <span>گل رز وحشی</span>
            <span>عکس: Ermell، CC BY-SA 4.0</span>
          </div>
        </div>

        <div className="mx-auto w-full max-w-md">
          <Link href="/" className="inline-block"><Wordmark size="md" /></Link>
          <h1 className="mt-8 text-3xl">ساخت حساب ولورا</h1>
          <p className="mt-2 text-sm text-ink-2">برای پیگیری سفارش، ذخیرهٔ نشانی و نوشتن دیدگاه.</p>
          <div className="mt-8">
            <RegisterForm next={next ? safeNextPath(next, "/account") : undefined} />
          </div>
        </div>
      </div>
    </div>
  );
}
