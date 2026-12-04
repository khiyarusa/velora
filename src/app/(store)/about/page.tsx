import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "دربارهٔ آذین",
  description: "آذین یک خانهٔ مراقبت پوست با فرمول‌های ساده و شفاف است؛ داستان، ارزش‌ها و رویکرد ما.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const page = await db.page.findUnique({ where: { slug: "about" } });
  if (!page || !page.isPublished) notFound();

  return (
    <div>
      <section className="container py-12 sm:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
          <div>
            <h1>زیبایی را ساده نگه می‌داریم.</h1>
            <p className="lead mt-6">
              آذین با این باور شروع شد که یک روتین خوب لازم نیست پیچیده باشد؛ باید شفاف، قابل تکرار و مهربان با پوست باشد.
            </p>
          </div>
          <div className="rounded-[28px] border border-rule bg-blush p-2 sm:p-3">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[22px]">
              <Image src="/images/editorial/about-still.jpg" alt="طبیعت بی‌جان محصولات آذین" width={1600} height={2000} sizes="(max-width: 1024px) 100vw, 45vw" className="h-full w-full object-cover" priority />
            </div>
            <p className="px-1 pt-3 text-xs text-muted">کالکسیون نور، ۱۴۰۵</p>
          </div>
        </div>
      </section>

      <section className="border-y border-rule bg-paper-2 section-tight">
        <div className="container grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <h2 className="text-3xl">سه تصمیم ساده</h2>
          <div>
            <div className="border-t border-ink">
              {[
                { title: "مواد را کامل می‌نویسیم", text: "فهرست مواد و هشدارها روی هر صفحهٔ محصول آمده است. اطلاعات نمایشی با برچسب مشخص می‌شوند." },
                { title: "روتین را کوتاه نگه می‌داریم", text: "محصولی می‌سازیم که کنار بقیهٔ روتین بایستد، نه به‌جای آن. کمتر، اما دقیق‌تر." },
                { title: "بسته‌بندی را کم می‌کنیم", text: "بسته‌بندی ساده و خوانا؛ بدون جعبه‌های اضافی و مواد غیرضروری." },
              ].map((item, index) => (
                <div key={item.title} className="grid gap-2 border-b border-rule py-5 sm:grid-cols-[32px_1fr] sm:gap-4">
                  <span className="num text-xs text-muted">{index + 1}</span>
                  <div>
                    <h3 className="text-lg font-medium">{item.title}</h3>
                    <p className="mt-1 text-sm leading-7 text-ink-2">{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="container section">
        <div className="mx-auto max-w-3xl">
          <div className="article-body">
            {page.body.split(/\n{2,}/).filter(Boolean).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          </div>
        </div>
      </section>

      <section className="border-t border-rule section-tight">
        <div className="container flex flex-wrap items-center justify-between gap-6">
          <div>
            <h2 className="text-3xl">از کجا شروع کنیم؟</h2>
            <p className="mt-2 text-sm text-ink-2">روتین روزانه یا کالکسیون‌های بر اساس نیاز پوست.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/shop" className="btn">دیدن محصولات</Link>
            <Link href="/collections/daily-routine" className="btn btn-primary">روتین روزانه</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
