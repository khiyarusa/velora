import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { Breadcrumbs } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

const pageLinks = [
  { slug: "about", label: "دربارهٔ ولورا", href: "/about" },
  { slug: "contact", label: "تماس با ما", href: "/pages/contact" },
  { slug: "faq", label: "پرسش‌های متداول", href: "/pages/faq" },
  { slug: "shipping", label: "ارسال و تحویل", href: "/pages/shipping" },
  { slug: "returns", label: "بازگشت کالا", href: "/pages/returns" },
  { slug: "privacy", label: "حریم خصوصی", href: "/pages/privacy" },
  { slug: "terms", label: "شرایط استفاده", href: "/pages/terms" },
];

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = await db.page.findUnique({ where: { slug }, select: { title: true, body: true } });
  if (!page) return { title: "صفحه پیدا نشد" };
  return { title: page.title, description: page.body.slice(0, 150), alternates: { canonical: `/pages/${slug}` } };
}

export default async function InfoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [page, settings] = await Promise.all([db.page.findUnique({ where: { slug } }), getSettings()]);
  if (!page || !page.isPublished) notFound();

  return (
    <div className="container py-8 sm:py-12">
      <Breadcrumbs items={[{ label: page.title }]} />
      <div className="mt-6 grid gap-10 lg:grid-cols-[200px_1fr] lg:gap-16">
        <aside>
          <p className="label">اطلاعات</p>
          <nav className="mt-4 flex flex-wrap gap-x-4 gap-y-2 lg:flex-col lg:gap-2" aria-label="صفحات اطلاعات">
            {pageLinks.map((link) => (
              <Link key={link.href} href={link.href} className={`text-sm ${link.slug === slug ? "text-ink" : "text-muted hover:text-accent"}`}>{link.label}</Link>
            ))}
          </nav>
        </aside>
        <article className="max-w-3xl">
          <h1>{page.title}</h1>
          <div className="article-body mt-8">
            {page.body.split(/\n{2,}/).filter(Boolean).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          </div>
          {slug === "contact" ? (
            <div className="mt-8 border-t border-rule pt-5 text-sm leading-7 text-ink-2">
              <p>ایمیل: <span dir="ltr">{settings["store.email"]}</span></p>
              <p>تلفن: <span dir="ltr">{settings["store.phone"]}</span></p>
              <p>ساعات پاسخ‌گویی: {settings["store.hours"]}</p>
              <p className="mt-3">تلگرام: <a href="https://t.me/Mozrd" className="link" target="_blank" rel="noreferrer">@Mozrd</a></p>
            </div>
          ) : null}
        </article>
      </div>
    </div>
  );
}
