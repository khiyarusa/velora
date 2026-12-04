import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ChevronLeft,
  Droplets,
  Flower2,
  PackageCheck,
  Palette,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Wind,
} from "lucide-react";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { getBestSellers, getFeaturedProducts, getNewArrivals } from "@/lib/products";
import { getActiveCampaigns, getStorePromotions } from "@/lib/promotions";
import { formatDate, formatToman } from "@/lib/text";
import { absoluteUrl } from "@/lib/utils";
import { ProductCard } from "@/components/store/product-card";
import { SectionHead } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  return {
    title: { absolute: settings["seo.title"] || "آذین | مراقبت پوست، هر روز تازه." },
    description: settings["seo.description"],
    alternates: { canonical: "/" },
  };
}

const categoryIcons: Record<string, typeof Sparkles> = {
  skincare: Sparkles,
  hair: Wind,
  body: Droplets,
  makeup: Palette,
  fragrance: Flower2,
};

const categoryTints = ["#FFF2F5", "#F3DCE5", "#E8E1F2", "#DDE9D8", "#FFF6E8", "#F7E4EA"];

export default async function HomePage() {
  const [settings, banners, featured, bestSellers, newArrivals, categories, articles, promotions] = await Promise.all([
    getSettings(),
    db.banner.findMany({ where: { isActive: true, placement: "home" }, orderBy: { sortOrder: "asc" }, take: 2 }),
    getFeaturedProducts(4),
    getBestSellers(8),
    getNewArrivals(8),
    db.category.findMany({
      where: { isActive: true, parentId: null },
      orderBy: { sortOrder: "asc" },
      take: 6,
      include: { _count: { select: { products: true } } },
    }),
    db.article.findMany({ where: { isPublished: true }, orderBy: { publishedAt: "desc" }, take: 3 }),
    getStorePromotions(),
  ]);

  const hero = banners[0];
  const campaign = getActiveCampaigns(promotions).find((promotion) => promotion.bannerImage && promotion.message);
  const featuredIds = new Set(featured.map((product) => product.id));
  const arrivals = newArrivals.filter((product) => !featuredIds.has(product.id)).slice(0, 4);
  const threshold = Number(settings["shipping.freeThreshold"]) || 1_500_000;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "AZIN",
        alternateName: "آذین",
        url: absoluteUrl("/"),
        slogan: "زیبایی، هر روز تازه.",
        sameAs: [settings["store.telegram"]].filter(Boolean),
      },
      {
        "@type": "WebSite",
        name: "AZIN | آذین",
        url: absoluteUrl("/"),
        inLanguage: "fa-IR",
        potentialAction: {
          "@type": "SearchAction",
          target: `${absoluteUrl("/shop")}?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section className="relative overflow-hidden border-b border-rule">
        <div className="container relative grid items-center gap-10 py-12 lg:min-h-[600px] lg:grid-cols-[1.02fr_0.98fr] lg:gap-16 lg:py-8">
          <div className="animate-rise max-w-2xl">
            <h1 className="mt-5 text-balance">
              پوستی که نفس می‌کشد،
              <span className="block text-ink">هر روز تازه.</span>
            </h1>
            <p className="lead mt-6">
              {hero?.subtitle ?? "سرم، مرطوب‌کننده و ضدآفتاب آذین؛ فرمول‌های روشن و ساده برای روتینی که هر روز تکرار می‌شود."}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={hero?.href ?? "/shop"} className="btn btn-primary">
                خرید کالکسیون
                <ArrowLeft className="h-4 w-4" aria-hidden />
              </Link>
              <Link href="/collections/daily-routine" className="btn">
                دیدن روتین روزانه
              </Link>
            </div>

          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-[32px] border border-white/70 bg-blush p-2 shadow-[var(--shadow-float)] sm:p-3">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[26px] bg-gradient-to-br from-blush via-paper-2 to-lavender lg:h-[480px] lg:aspect-auto">
                <Image
                  src={hero?.imageUrl ?? "/images/editorial/hero-still.jpg"}
                  alt="طبیعت بی‌جان محصولات مراقبت پوست آذین"
                  width={1600}
                  height={2000}
                  priority
                  sizes="(max-width: 1024px) 100vw, 48vw"
                  className="h-full w-full scale-105 object-cover object-[50%_76%]"
                />
              </div>
            </div>

            <div className="absolute -end-3 top-6 hidden rounded-full border border-white/70 bg-card/95 px-3 py-2 text-[11px] text-ink-2 shadow-sm sm:block">
              <span className="me-1 inline-block h-2 w-2 rounded-full bg-pistachio" />
              انتخاب‌های تازهٔ فصل
            </div>
          </div>
        </div>
        <div className="container">
          <div className="grid gap-4 border-t border-rule pt-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: PackageCheck, title: "ارسال رایگان", text: `برای سفارش‌های بالای ${formatToman(threshold)}` },
              { icon: RotateCcw, title: "بازگشت آسان", text: `تا ${settings["returns.days"] ?? "۷"} روز برای محصول بازنشده` },
              { icon: ShieldCheck, title: "پرداخت امن", text: "پرداخت این نسخه شبیه‌سازی‌شده است" },
              { icon: Sparkles, title: "انتخاب ساده", text: "روتین کوتاه، مواد خوانا" },
            ].map((item) => (
              <div key={item.title} className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                  <item.icon className="h-4 w-4" strokeWidth={1.6} aria-hidden />
                </span>
                <div>
                  <p className="text-sm">{item.title}</p>
                  <p className="mt-0.5 text-[11px] leading-6 text-muted">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHead
            title="از کجا شروع کنیم؟"
            description="از نیاز پوست شروع کنید؛ آذین مسیر کوتاه‌تری تا روتین درست دارد."
            action={<Link href="/shop" className="link-quiet text-sm">همهٔ محصولات</Link>}
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category, index) => {
              const Icon = categoryIcons[category.slug] ?? Sparkles;
              return (
                <Link
                  key={category.id}
                  href={`/category/${category.slug}`}
                  className="group relative min-h-40 overflow-hidden rounded-[22px] border border-rule p-6 transition-transform duration-300 hover:-translate-y-1"
                  style={{ backgroundColor: categoryTints[index % categoryTints.length] }}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-card/80 text-accent shadow-sm">
                    <Icon className="h-5 w-5" strokeWidth={1.5} aria-hidden />
                  </span>
                  <h3 className="mt-5 text-xl">{category.name}</h3>
                  <p className="mt-1 text-xs text-ink-2">{category._count.products} محصول</p>
                  <ChevronLeft className="absolute bottom-6 end-6 h-5 w-5 text-accent transition-transform duration-200 group-hover:-translate-x-1" aria-hidden />
                </Link>
              );
            })}
            <Link
              href="/collections"
              className="group relative min-h-40 overflow-hidden rounded-[22px] border border-accent/15 bg-ink p-6 text-paper transition-transform duration-300 hover:-translate-y-1"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-paper/10 text-paper">
                <Flower2 className="h-5 w-5" strokeWidth={1.5} aria-hidden />
              </span>
              <h3 className="mt-5 text-xl text-paper">کالکسیون‌های آذین</h3>
              <p className="mt-1 text-xs text-paper/60">بر اساس نیاز، روتین و فصل</p>
              <ChevronLeft className="absolute bottom-6 end-6 h-5 w-5 text-paper/80 transition-transform duration-200 group-hover:-translate-x-1" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      <section className="border-y border-rule bg-paper-2/70 section-tight">
        <div className="container">
          <SectionHead
            title="انتخاب‌های این هفته"
            description="چهار محصولی که بیشترین هماهنگی را با روتین روزانه دارند."
            action={<Link href="/shop?sort=popular" className="link-quiet text-sm">دیدن همه</Link>}
          />
          <div className="grid grid-cols-1 gap-x-4 gap-y-10 min-[420px]:grid-cols-2 sm:gap-x-6 lg:grid-cols-4">
            {featured.map((product, index) => (
              <ProductCard key={product.id} product={product} priority={index < 2} />
            ))}
          </div>
        </div>
      </section>

      {campaign ? (
        <section className="section">
          <div className="container">
            <div className="grid overflow-hidden rounded-[28px] border border-rule bg-card shadow-[var(--shadow-card)] lg:grid-cols-[1.05fr_0.95fr]">
              <div className="relative min-h-72 overflow-hidden bg-blush">
                <Image
                  src={campaign.bannerImage!}
                  alt={campaign.title ?? "کمپین آذین"}
                  width={1400}
                  height={1050}
                  sizes="(max-width: 1024px) 100vw, 52vw"
                  className="h-full w-full object-cover"
                />
                <span className="absolute start-4 top-4 rounded-full bg-card/95 px-3 py-1.5 text-[11px] text-accent">کمپین فصل</span>
              </div>
              <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">
                <h2 className="mt-4 text-3xl sm:text-4xl">{campaign.title ?? campaign.internalName}</h2>
                <p className="mt-4 max-w-xl text-sm leading-7 text-ink-2">{campaign.message}</p>
                {campaign.code ? (
                  <p className="mt-5 inline-flex w-fit items-center gap-2 rounded-full border border-dashed border-accent/40 bg-accent-soft px-4 py-2 text-xs text-accent">
                    کد تخفیف: <span dir="ltr" className="font-medium">{campaign.code}</span>
                  </p>
                ) : null}
                <Link href={campaign.scope === "SHIPPING" ? "/shop" : "/shop?sort=popular"} className="btn btn-primary mt-7 w-fit">
                  دیدن محصولات کمپین
                  <ArrowLeft className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <section className="section-tight">
        <div className="container">
          <SectionHead
            title="تازه‌ها"
            description="ورودهای تازهٔ این هفته، برای کسانی که دوست دارند اول ببینند."
            action={<Link href="/shop?sort=newest" className="link-quiet text-sm">همهٔ تازه‌ها</Link>}
          />
          <div className="grid grid-cols-1 gap-x-4 gap-y-10 min-[420px]:grid-cols-2 sm:gap-x-6 lg:grid-cols-4">
            {arrivals.map((product, index) => (
              <ProductCard key={product.id} product={product} priority={index < 2} />
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-rule bg-paper-2/70 section-tight">
        <div className="container">
          <SectionHead
            title="پرفروش‌های آذین"
            description="انتخاب‌هایی که بیشتر از همه تکرار شده‌اند."
            action={<Link href="/shop?sort=popular" className="link-quiet text-sm">همهٔ پرفروش‌ها</Link>}
          />
          <div className="grid grid-cols-1 gap-x-4 gap-y-10 min-[420px]:grid-cols-2 sm:gap-x-6 lg:grid-cols-4">
            {bestSellers.slice(0, 4).map((product, index) => (
              <ProductCard key={product.id} product={product} priority={index < 2} />
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
          <div className="order-2 lg:order-1">
            <h2 className="mt-4 text-balance">روتین را کوتاه می‌کنیم، انتخاب را روشن.</h2>
            <p className="lead mt-6">
              آذین با این باور شروع شد که یک روتین خوب لازم نیست پیچیده باشد؛ باید شفاف، قابل تکرار و مهربان با پوست باشد.
            </p>
            <div className="mt-8 grid gap-4 border-t border-rule pt-6 sm:grid-cols-3">
              {[
                { title: "مواد خوانا", text: "فهرست مواد و روش استفاده روی هر محصول." },
                { title: "روتین کوتاه", text: "چند قدم روشن، بدون محصول اضافه." },
                { title: "انتخاب روزانه", text: "فرمول‌هایی که تکرارشان آسان است." },
              ].map((item) => (
                <div key={item.title}>
                  <p className="text-sm font-medium">{item.title}</p>
                  <p className="mt-1 text-[11px] leading-6 text-muted">{item.text}</p>
                </div>
              ))}
            </div>
            <Link href="/about" className="btn mt-8">داستان آذین</Link>
          </div>
          <div className="order-1 lg:order-2">
            <div className="overflow-hidden rounded-[28px] border border-rule bg-pistachio p-2 shadow-[var(--shadow-card)] sm:p-3">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[22px]">
                <Image
                  src="/images/editorial/about-still.jpg"
                  alt="طبیعت بی‌جان محصولات آذین روی سکو"
                  width={1600}
                  height={1200}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-rule bg-paper-2/70 section-tight">
        <div className="container">
          <SectionHead
            title="از ژورنال"
            description="یادداشت‌هایی دربارهٔ روتین، مواد و انتخاب‌های ساده."
            action={<Link href="/journal" className="link-quiet text-sm">همهٔ نوشته‌ها</Link>}
          />
          <div className="grid gap-4 md:grid-cols-3">
            {articles.map((article) => (
              <Link key={article.id} href={`/journal/${article.slug}`} className="group overflow-hidden rounded-[22px] border border-rule bg-card transition-transform duration-300 hover:-translate-y-1">
                <div className="relative aspect-[16/10] overflow-hidden bg-paper-3">
                  <Image src={article.coverImage ?? "/images/editorial/rose.jpg"} alt={article.title} width={800} height={500} sizes="(max-width: 768px) 100vw, 33vw" className="h-full w-full object-cover" />
                </div>
                <div className="p-5">
                  <h3 className="text-lg font-medium group-hover:text-accent">{article.title}</h3>
                  <p className="mt-2 line-clamp-2 text-xs leading-6 text-muted">{article.excerpt}</p>
                  <time dateTime={article.publishedAt?.toISOString()} className="mt-4 block text-[11px] text-muted">
                    {article.publishedAt ? formatDate(article.publishedAt) : ""}
                  </time>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

    </>
  );
}
