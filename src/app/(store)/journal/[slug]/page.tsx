import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/text";
import { Breadcrumbs } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = await db.article.findFirst({ where: { slug, isPublished: true }, select: { title: true, excerpt: true, coverImage: true } });
  if (!article) return { title: "یادداشت پیدا نشد" };
  return {
    title: article.title,
    description: article.excerpt,
    alternates: { canonical: `/journal/${slug}` },
    openGraph: { title: article.title, description: article.excerpt, images: article.coverImage ? [article.coverImage] : undefined, type: "article" },
  };
}

export default async function JournalArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await db.article.findFirst({ where: { slug, isPublished: true } });
  if (!article) notFound();

  const paragraphs = article.body.split(/\n{2,}/).filter(Boolean);
  const related = await db.article.findMany({ where: { isPublished: true, id: { not: article.id } }, orderBy: { publishedAt: "desc" }, take: 2 });

  return (
    <article className="container py-8 sm:py-12">
      <Breadcrumbs items={[{ label: "ژورنال", href: "/journal" }, { label: article.title }]} />
      <header className="mx-auto mt-8 max-w-3xl text-center">
        <time dateTime={article.publishedAt?.toISOString()} className="text-xs text-muted">{article.publishedAt ? formatDate(article.publishedAt) : ""}</time>
        <h1 className="mt-4 text-balance text-4xl sm:text-5xl">{article.title}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-ink-2">{article.excerpt}</p>
        <p className="mt-3 text-xs text-muted">{article.author}</p>
      </header>

      <div className="mx-auto mt-10 max-w-5xl border border-rule bg-paper-2 p-2 sm:p-3">
        <div className="relative aspect-[16/9] overflow-hidden">
          <Image src={article.coverImage ?? "/images/editorial/rose.jpg"} alt={article.title} width={1800} height={1013} sizes="100vw" className="h-full w-full object-cover" priority />
        </div>
      </div>

      <div className="article-body mx-auto mt-12">
        {paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
      </div>

      <div className="mx-auto mt-14 max-w-3xl border-t border-ink pt-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm">این یادداشت بخشی از ژورنال ولورا است.</p>
          <Link href="/shop" className="btn btn-sm">دیدن محصولات</Link>
        </div>
      </div>

      {related.length > 0 ? (
        <section className="mx-auto mt-16 max-w-5xl border-t border-rule pt-8">
          <h2 className="text-2xl">بیشتر بخوانید</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            {related.map((item) => (
              <Link key={item.id} href={`/journal/${item.slug}`} className="group border-t border-rule pt-4">
                <h3 className="text-xl font-normal group-hover:text-accent">{item.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-ink-2">{item.excerpt}</p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
