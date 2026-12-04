import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/text";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ژورنال",
  description: "یادداشت‌های ولورا دربارهٔ روتین، مواد مؤثر و انتخاب‌های ساده برای پوست.",
  alternates: { canonical: "/journal" },
};

export default async function JournalPage() {
  const articles = await db.article.findMany({ where: { isPublished: true }, orderBy: { publishedAt: "desc" } });
  const [lead, ...rest] = articles;

  return (
    <div className="container py-12 sm:py-16">
      <div className="max-w-2xl">
        <h1>ژورنال ولورا</h1>
        <p className="lead mt-4">یادداشت‌هایی کوتاه و کاربردی دربارهٔ روتین، مواد و انتخاب‌هایی که هر روز تکرار می‌شوند.</p>
      </div>

      {lead ? (
        <Link href={`/journal/${lead.slug}`} className="group mt-12 grid gap-8 border-t border-ink pt-8 lg:grid-cols-2 lg:items-center">
          <div className="relative aspect-[4/3] overflow-hidden bg-paper-2">
            <Image src={lead.coverImage ?? "/images/editorial/rose.jpg"} alt={lead.title} width={1600} height={1200} sizes="(max-width: 1024px) 100vw, 50vw" className="h-full w-full object-cover" priority />
          </div>
          <div>
            <time dateTime={lead.publishedAt?.toISOString()} className="text-xs text-muted">{lead.publishedAt ? formatDate(lead.publishedAt) : ""}</time>
            <h2 className="mt-3 text-3xl group-hover:text-accent sm:text-4xl">{lead.title}</h2>
            <p className="mt-4 max-w-xl text-sm leading-7 text-ink-2">{lead.excerpt}</p>
            <span className="mt-6 inline-block text-sm underline underline-offset-4">خواندن یادداشت</span>
          </div>
        </Link>
      ) : null}

      <div className="mt-14 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {rest.map((article) => (
          <Link key={article.id} href={`/journal/${article.slug}`} className="group">
            <div className="relative aspect-[4/3] overflow-hidden bg-paper-2">
              <Image src={article.coverImage ?? "/images/editorial/rose.jpg"} alt={article.title} width={800} height={600} sizes="(max-width: 640px) 100vw, 33vw" className="h-full w-full object-cover" />
            </div>
            <time dateTime={article.publishedAt?.toISOString()} className="mt-4 block text-xs text-muted">{article.publishedAt ? formatDate(article.publishedAt) : ""}</time>
            <h2 className="mt-2 text-2xl font-normal group-hover:text-accent">{article.title}</h2>
            <p className="mt-2 line-clamp-2 text-sm leading-7 text-ink-2">{article.excerpt}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
