import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ChevronLeft, PackageCheck, RotateCcw, Send, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { getBestSellers, getFeaturedProducts } from "@/lib/products";
import { getActiveCampaigns, getStorePromotions } from "@/lib/promotions";
import { formatDate, formatToman } from "@/lib/text";
import { absoluteUrl } from "@/lib/utils";
import { ProductCard } from "@/components/store/product-card";
import { Price } from "@/components/ui/price";
import { SectionHead } from "@/components/ui/primitives";
import { NewsletterForm } from "@/components/store/newsletter-form";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  return {
    title: { absolute: settings["seo.title"] || "VELORA | زیبایی، امضای توست." },
    description: settings["seo.description"],
    alternates: { canonical: "/" },
  };
}

export default async function HomePage() {
  const [settings, banners, featured, bestSellers, concerns, articles, routineProducts, promotions] = await Promise.all([
    getSettings(),
    db.banner.findMany({ where: { isActive: true, placement: "home" }, orderBy: { sortOrder: "asc" }, take: 2 }),
    getFeaturedProducts(4),
    getBestSellers(7),
    db.collection.findMany({
      where: { isActive: true, kind: "CONCERN" },
      orderBy: { sortOrder: "asc" },
      take: 5,
    }),
    db.article.findMany({ where: { isPublished: true }, orderBy: { publishedAt: "desc" }, take: 3 }),
    db.product.findMany({
      where: {
        isActive: true,
        status: "ACTIVE",
        slug: { in: ["cleansing-oil", "serum-niacinamide", "cream-ceramide"] },
      },
      select: {
        name: true,
        slug: true,
        basePrice: true,
        images: { take: 1, select: { url: true, alt: true } },
        variants: { where: { isActive: true }, take: 1, select: { name: true, stock: true } },
      },
    }),
    getStorePromotions(),
  ]);

  const hero = banners[0];
  const campaignBanner = banners[1];
  const campaign = getActiveCampaigns(promotions).find((promotion) => promotion.bannerImage && promotion.message);
  const routineOrder = ["cleansing-oil", "serum-niacinamide", "cream-ceramide"];
  const routine = routineOrder
    .map((slug) => routineProducts.find((product) => product.slug === slug))
    .filter((product): product is (typeof routineProducts)[number] => Boolean(product));

  const lead = featured[0];
  const side = featured.slice(1, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "VELORA",
        url: absoluteUrl("/"),
        slogan: "زیبایی، امضای توست.",
        sameAs: [settings["store.telegram"]].filter(Boolean),
      },
      {
        "@type": "WebSite",
        name: "VELORA",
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

      <section className="border-b border-rule">
        <div className="container grid min-h-[600px] items-center gap-10 py-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:py-10" style={{ minHeight: "min(720px, calc(100svh - 112px))" }}>
          <div className="animate-rise max-w-xl">
            <h1 className="text-balance">{hero?.title ?? "زیبایی، امضای توست."}</h1>
            <p className="lead mt-6">
              {hero?.subtitle ?? "مراقبتی ساده و شفاف برای پوست، ساخته‌شده در ایران."}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={hero?.href ?? "/shop"} className="btn btn-primary">
                دیدن محصولات
                <ArrowLeft className="h-4 w-4" aria-hidden />
              </Link>
              <Link href="/collections/daily-routine" className="btn">
                روتین روزانه
              </Link>
            </div>
            <p className="mt-6 text-xs text-muted">ارسال رایگان برای سفارش‌های بالای {formatToman(Number(settings["shipping.freeThreshold"]))}</p>
          </div>

          <figure className="relative">
            <div className="border border-rule bg-paper-2 p-2 sm:p-3">
              <div className="relative aspect-[4/5] overflow-hidden bg-paper-2 sm:aspect-[5/6] lg:aspect-auto lg:h-[calc(100svh-300px)] lg:max-h-[610px] lg:min-h-[430px]">
                <Image
                  src={hero?.imageUrl ?? "/images/editorial/hero-still.jpg"}
                  alt="طبیعت بی‌جان از بطری‌های مراقبت پوست ولورا روی سنگ"
                  width={1600}
                  height={2000}
                  priority
                  sizes="(max-width: 1024px) 100vw, 48vw"
                  className="h-full w-full object-cover lg:object-[50%_70%]"
                />
              </div>
            </div>
            <figcaption className="mt-3 flex items-center justify-between gap-4 text-xs text-muted">
              <span>سرم روشن‌کننده، ۳۰ میلی‌لیتر</span>
              <span>کالکسیون نور</span>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {campaign ? (
            <div className="mb-14 grid items-stretch border border-rule bg-card p-2 md:grid-cols-[0.85fr_1.15fr]">
              <div className="relative min-h-56 overflow-hidden bg-paper-2">
                <Image src={campaign.bannerImage!} alt={campaign.title ?? "کمپین ولورا"} width={1200} height={900} sizes="(max-width: 768px) 100vw, 40vw" className="h-full w-full object-cover" />
              </div>
              <div className="flex flex-col justify-center p-6 sm:p-10">
                <h2 className="text-3xl sm:text-4xl">{campaign.title ?? campaign.internalName}</h2>
                <p className="mt-4 max-w-xl text-sm leading-7 text-ink-2">{campaign.message}</p>
                <Link href={campaign.scope === "SHIPPING" ? "/shop" : "/shop?sort=popular"} className="btn mt-6 w-fit">دیدن محصولات کمپین</Link>
              </div>
            </div>
          ) : null}
          <SectionHead
            title="برای صبح‌های روشن"
            description="سرم، مرطوب‌کننده و ضدآفتابی که کنار هم یک روتین ساده می‌سازند."
            action={<Link href="/collections/brightening" className="btn btn-sm">کالکسیون نور<ChevronLeft className="h-4 w-4" /></Link>}
          />
          {lead ? (
            <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
              <div className="lg:col-span-7">
                <Link href={`/product/${lead.slug}`} className="group block">
                  <div className="product-media">
                    <Image src={lead.image} alt={lead.imageAlt} width={1200} height={1500} sizes="(max-width: 1024px) 100vw, 55vw" className="h-full w-full object-cover" />
                  </div>
                  <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <h3 className="text-[var(--text-title)] font-medium group-hover:text-accent">{lead.name}</h3>
                      <p className="mt-1 text-[11px] text-muted">{lead.brand.name}</p>
                    </div>
                    <Price price={lead.price} compareAtPrice={lead.compareAtPrice} />
                  </div>
                </Link>
              </div>
              <div className="lg:col-span-5">
                <ul className="border-t border-ink">
                  {side.map((product) => (
                    <li key={product.id} className="border-b border-rule">
                      <Link href={`/product/${product.slug}`} className="group flex items-center gap-5 py-5">
                        <div className="relative h-28 w-24 shrink-0 overflow-hidden bg-paper-2">
                          <Image src={product.image} alt={product.imageAlt} width={240} height={300} sizes="96px" className="h-full w-full object-cover" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-base font-medium group-hover:text-accent">{product.name}</h3>
                          <p className="mt-1 text-[11px] text-muted">{product.brand.name}</p>
                          <p className="mt-1 line-clamp-1 text-xs text-muted">{product.subtitle}</p>
                          <Price className="mt-2" price={product.price} compareAtPrice={product.compareAtPrice} size="sm" />
                        </div>
                      </Link>
                    </li>
                  ))}
                  <li className="pt-5">
                    <p className="max-w-sm text-xs leading-6 text-muted">
                      هر محصول با یک صفحهٔ مواد، روش استفاده و هشدارهای خودش ارائه می‌شود. اطلاعات نمایشی با برچسب مشخص شده‌اند.
                    </p>
                  </li>
                </ul>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <section className="border-y border-rule bg-paper-2 section-tight">
        <div className="container">
          <SectionHead
            title="پوستت چه می‌خواهد؟"
            description="از نیاز شروع کنیم، نه از قفسه. کالکسیون‌ها بر اساس پوست و روتین چیده شده‌اند."
            action={<Link href="/collections" className="link-quiet text-sm">همهٔ کالکسیون‌ها</Link>}
          />
          <div className="border-t border-ink">
            {concerns.map((collection, index) => (
              <Link
                key={collection.id}
                href={`/collections/${collection.slug}`}
                className="group grid grid-cols-[auto_1fr_auto] items-center gap-4 border-b border-rule py-5 sm:gap-6 sm:py-6"
              >
                <span className="num w-6 text-xs text-muted">{index + 1}</span>
                <div className="min-w-0">
                  <h3 className="text-2xl font-normal transition-colors group-hover:text-accent">{collection.title}</h3>
                  <p className="mt-1 line-clamp-1 text-xs text-muted sm:text-sm">{collection.description}</p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="hidden text-xs text-muted sm:block">دیدن کالکسیون</span>
                  <ChevronLeft className="h-5 w-5 text-muted transition-transform duration-200 group-hover:-translate-x-1 group-hover:text-accent" aria-hidden />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHead
            title="پرفروش‌ها"
            description="انتخاب‌هایی که بیشتر از همه تکرار شده‌اند."
            action={<Link href="/shop?sort=popular" className="link-quiet text-sm">همهٔ محصولات</Link>}
          />
          <div className="no-scrollbar grid grid-cols-1 gap-4 pb-2 min-[420px]:grid-cols-2 sm:flex sm:snap-x sm:gap-6 sm:overflow-x-auto" style={{ contain: "layout paint" }}>
            {bestSellers.map((product, index) => (
              <div key={product.id} className="w-full shrink-0 snap-start sm:w-[300px]">
                <ProductCard product={product} priority={index < 2} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-rule">
        <div className="container grid items-center gap-10 py-14 lg:grid-cols-2 lg:gap-20 lg:py-20">
          <div className="lg:order-2">
            <div className="border border-rule bg-paper-2 p-2 sm:p-3">
              <div className="relative aspect-[4/3] overflow-hidden">
                <Image src="/images/editorial/rose.jpg" alt="گل رز وحشی با پرچم‌های طلایی" width={1800} height={1350} sizes="(max-width: 1024px) 100vw, 50vw" className="h-full w-full object-cover" />
              </div>
            </div>
            <p className="mt-3 text-xs text-muted">گل رز وحشی، تصویر ادیتوریال. عکس: Ermell، CC BY-SA 4.0</p>
          </div>
          <div className="lg:order-1">
            <h2 className="text-balance">محصول را کم می‌سازیم، دقیق.</h2>
            <p className="lead mt-6">
              هر فرمول با یک هدف روشن نوشته می‌شود و موادش را کامل روی صفحه می‌خوانید. نه بیشتر، نه پنهان.
            </p>
            <p className="mt-4 max-w-lg text-sm leading-7 text-ink-2">
              از پاک‌کننده‌ای که پوست را خشک نمی‌کند تا ضدآفتابی که زیر آرایش می‌نشیند؛ انتخاب‌ها برای تکرار روزانه ساخته شده‌اند.
            </p>
            <Link href="/about" className="btn mt-8">دربارهٔ ولورا</Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHead
            title="روتین شب، سه قدم"
            description="پاک‌سازی، تعادل و آبرسانی. همین سه قدم برای بیشتر شب‌ها کافی است."
            action={campaignBanner ? <Link href={campaignBanner.href} className="link-quiet text-sm">{campaignBanner.title}</Link> : undefined}
          />
          <ol className="grid gap-6 md:grid-cols-3">
            {routine.map((product, index) => (
              <li key={product.slug} className="border-t border-ink pt-5">
                <Link href={`/product/${product.slug}`} className="group block">
                  <div className="flex items-start justify-between gap-4">
                    <span className="num font-display text-3xl text-accent">{index + 1}</span>
                    <div className="relative aspect-[4/5] w-28 overflow-hidden bg-paper-2">
                      <Image src={product.images[0]?.url ?? ""} alt={product.images[0]?.alt ?? product.name} width={280} height={350} sizes="112px" className="h-full w-full object-cover" />
                    </div>
                  </div>
                  <h3 className="mt-5 text-lg font-medium group-hover:text-accent">{product.name}</h3>
                  <p className="mt-1 text-xs text-muted">{index === 0 ? "روغن پاک‌کننده، برای برداشتن ضدآفتاب و آرایش" : index === 1 ? "سرم تعادل‌بخش، برای پوست چرب و مختلط" : "کرم سرامید، برای قفل‌کردن رطوبت"}</p>
                  <Price className="mt-3" price={product.basePrice} size="sm" />
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-rule bg-paper-2 section-tight">
        <div className="container">
          <SectionHead title="از ژورنال" description="یادداشت‌هایی دربارهٔ روتین، مواد و انتخاب‌های ساده." action={<Link href="/journal" className="link-quiet text-sm">همهٔ نوشته‌ها</Link>} />
          <div className="border-t border-ink">
            {articles.map((article) => (
              <Link key={article.id} href={`/journal/${article.slug}`} className="group grid gap-4 border-b border-rule py-5 sm:grid-cols-[160px_1fr_auto] sm:items-center sm:gap-6">
                <div className="relative aspect-[4/3] overflow-hidden bg-paper-3">
                  <Image src={article.coverImage ?? "/images/editorial/rose.jpg"} alt={article.title} width={400} height={300} sizes="160px" className="h-full w-full object-cover" />
                </div>
                <div>
                  <h3 className="text-xl font-normal group-hover:text-accent">{article.title}</h3>
                  <p className="mt-1 line-clamp-1 text-xs text-muted">{article.excerpt}</p>
                </div>
                <time dateTime={article.publishedAt?.toISOString()} className="text-xs text-muted">{article.publishedAt ? formatDate(article.publishedAt) : ""}</time>
              </Link>
            ))}
          </div>

          <div className="mt-10 grid items-end gap-8 border-t border-rule pt-8 lg:grid-cols-2 lg:gap-20">
            <div>
              <h2 className="text-3xl">نامهٔ ولورا</h2>
              <p className="mt-3 max-w-md text-sm leading-7 text-ink-2">
                هر چند هفته یک یادداشت کوتاه دربارهٔ مواد، روتین و انتخاب‌های تازه. بدون تبلیغ پیوسته.
              </p>
            </div>
            <NewsletterForm />
          </div>
        </div>
      </section>

      <section className="border-t border-rule">
        <div className="container grid gap-6 py-10 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: PackageCheck, title: "ارسال رایگان", text: `برای سفارش‌های بالای ${formatToman(Number(settings["shipping.freeThreshold"]))}` },
            { icon: RotateCcw, title: "بازگشت ۷ روزه", text: "برای محصولات بازنشده و سالم" },
            { icon: ShieldCheck, title: "پرداخت امن", text: "پرداخت این نسخه شبیه‌سازی‌شده است" },
            { icon: Send, title: "پرسش دارید؟", text: "در تلگرام @Mozrd پاسخ می‌دهیم" },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-3">
              <item.icon className="mt-0.5 h-5 w-5 shrink-0 text-accent" strokeWidth={1.4} aria-hidden />
              <div>
                <p className="text-sm">{item.title}</p>
                <p className="mt-1 text-xs leading-6 text-muted">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
