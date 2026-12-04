import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus, ShieldAlert, Sparkles } from "lucide-react";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { getProductBySlug, getRelatedProducts } from "@/lib/products";
import { getStorePromotions, priceVariant } from "@/lib/promotions";
import { formatDate } from "@/lib/text";
import { SKIN_TYPE_LABELS } from "@/lib/constants";
import { absoluteUrl } from "@/lib/utils";
import { Breadcrumbs } from "@/components/ui/primitives";
import { Rating } from "@/components/ui/price";
import { ProductGallery } from "@/components/store/product-gallery";
import { BuyBox } from "@/components/store/buy-box";
import { ReviewForm } from "@/components/store/review-form";
import { RecentlyViewed } from "@/components/store/recently-viewed";
import { ProductCard } from "@/components/store/product-card";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "محصول پیدا نشد" };
  return {
    title: product.seoTitle ?? product.name,
    description: product.seoDescription ?? product.subtitle ?? product.description.slice(0, 150),
    alternates: { canonical: `/product/${slug}` },
    openGraph: {
      title: product.name,
      description: product.subtitle ?? product.description.slice(0, 150),
      images: product.images[0] ? [{ url: product.images[0].url, alt: product.images[0].alt }] : undefined,
      type: "website",
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [user, settings, related, promotions] = await Promise.all([
    getSessionUser(),
    getSettings(),
    getRelatedProducts(product.id, product.categoryId, 4),
    getStorePromotions(),
  ]);
  const pricedVariants = product.variants.map((variant) => ({
    ...variant,
    pricing: priceVariant({ ...product, categoryParentId: product.category.parentId }, variant, promotions),
  }));

  const wishlist = user
    ? await db.wishlist.findUnique({ where: { userId_productId: { userId: user.id, productId: product.id } } })
    : null;
  const ownReview = user
    ? await db.review.findUnique({ where: { productId_userId: { productId: product.id, userId: user.id } } })
    : null;

  const price = pricedVariants.length ? Math.min(...pricedVariants.map((variant) => variant.pricing.price)) : product.basePrice;
  const inStock = pricedVariants.some((variant) => variant.stock > 0);
  const activeLabels = product.labelAssignments.map((assignment) => assignment.label).filter((label) => label.isActive);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.images.map((image) => absoluteUrl(image.url)),
    sku: product.sku ?? product.variants[0]?.sku,
    brand: { "@type": "Brand", name: product.brand.name },
    category: product.category.name,
    offers: {
      "@type": "Offer",
      url: absoluteUrl(`/product/${product.slug}`),
      priceCurrency: "IRR",
      price: String(price * 10),
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: { "@type": "Organization", name: "VELORA" },
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="container py-6">
        <Breadcrumbs
          items={[
            ...(product.category.parent ? [{ label: product.category.parent.name, href: `/category/${product.category.parent.slug}` }] : []),
            { label: product.category.name, href: `/category/${product.category.slug}` },
            { label: product.name },
          ]}
        />
      </div>

      <div className="container grid gap-10 pb-16 lg:grid-cols-2 lg:gap-16">
        <div>
          <ProductGallery images={product.images} productName={product.name} />
        </div>

        <div className="lg:sticky lg:top-28 lg:self-start">
          <h1 className="text-[clamp(2rem,3vw+1rem,2.9rem)] leading-[1.3]">{product.name}</h1>
          {product.subtitle ? <p className="mt-3 text-sm leading-7 text-ink-2">{product.subtitle}</p> : null}

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <Link href={`/shop?brand=${product.brand.slug}`} className="text-xs text-muted hover:text-accent">{product.brand.name}</Link>
            {product.ratingCount > 0 ? (
              <a href="#reviews" className="flex items-center gap-2 hover:text-accent">
                <Rating value={product.ratingAverage} count={product.ratingCount} />
                <span className="text-xs text-muted">خواندن دیدگاه‌ها</span>
              </a>
            ) : (
              <span className="text-xs text-muted">اولین دیدگاه را بنویسید</span>
            )}
            {activeLabels.map((label) => (
              <span key={label.id} className="badge" style={{ backgroundColor: label.color, color: label.textColor, borderColor: label.color }}>{label.name}</span>
            ))}
            {product.collections.map((collection) => (
              <Link key={collection.slug} href={`/collections/${collection.slug}`} className="badge hover:border-ink">{collection.title}</Link>
            ))}
          </div>

          <div className="mt-7">
            <BuyBox
              productId={product.id}
              variants={pricedVariants.map((variant) => ({
                id: variant.id,
                name: variant.name,
                price: variant.pricing.price,
                originalPrice: variant.pricing.originalPrice,
                compareAtPrice: variant.pricing.compareAtPrice,
                promotionTitle: variant.pricing.promotion?.title ?? null,
                imageUrl: variant.imageUrl,
                stock: variant.stock,
              }))}
              wishlistActive={Boolean(wishlist)}
              freeShippingThreshold={Number(settings["shipping.freeThreshold"]) || 1_500_000}
              returnsDays={settings["returns.days"] || "7"}
            />
          </div>

          <div className="mt-8 border-t border-ink">
            <details className="accordion border-b border-rule" open>
              <summary className="text-sm">دربارهٔ این محصول<Plus className="accordion-icon h-4 w-4" strokeWidth={1.5} /></summary>
              <div className="accordion-body text-sm leading-7">{product.description}</div>
            </details>
            <details className="accordion border-b border-rule">
              <summary className="text-sm">روش استفاده<Plus className="accordion-icon h-4 w-4" strokeWidth={1.5} /></summary>
              <div className="accordion-body text-sm leading-7">{product.howToUse ?? "روش استفاده برای این محصول ثبت نشده است."}</div>
            </details>
            <details className="accordion border-b border-rule">
              <summary className="text-sm">مواد مؤثر<Plus className="accordion-icon h-4 w-4" strokeWidth={1.5} /></summary>
              <div className="accordion-body">
                <ul className="divide-y divide-rule">
                  {product.ingredients.map((ingredient) => (
                    <li key={ingredient.id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                      <span>{ingredient.name}</span>
                      {ingredient.note ? <span className="text-xs text-muted">{ingredient.note}</span> : null}
                    </li>
                  ))}
                </ul>
                {product.ingredientsText ? <p className="mt-4 text-xs leading-6 text-muted" dir="ltr">{product.ingredientsText}</p> : null}
              </div>
            </details>
            {product.warnings ? (
              <details className="accordion border-b border-rule">
                <summary className="text-sm">هشدارها و نگهداری<Plus className="accordion-icon h-4 w-4" strokeWidth={1.5} /></summary>
                <div className="accordion-body flex gap-3 text-sm leading-7">
                  <ShieldAlert className="mt-1 h-4 w-4 shrink-0 text-accent" strokeWidth={1.5} />
                  <p>{product.warnings}</p>
                </div>
              </details>
            ) : null}
            <details className="accordion border-b border-rule">
              <summary className="text-sm">مشخصات و سازنده<Plus className="accordion-icon h-4 w-4" strokeWidth={1.5} /></summary>
              <div className="accordion-body">
                <dl className="grid gap-2 text-sm">
                  {product.attributes.map((attribute) => (
                    <div key={attribute.id} className="flex items-center justify-between gap-4 border-b border-rule/60 py-2">
                      <dt className="text-muted">{attribute.label}</dt>
                      <dd>{attribute.value}</dd>
                    </div>
                  ))}
                  <div className="flex items-center justify-between gap-4 border-b border-rule/60 py-2"><dt className="text-muted">سازنده</dt><dd>{product.manufacturer ?? "ثبت نشده"}</dd></div>
                  <div className="flex items-center justify-between gap-4 py-2"><dt className="text-muted">کشور مبدأ</dt><dd>{product.countryOfOrigin ?? "ثبت نشده"}</dd></div>
                </dl>
              </div>
            </details>
          </div>

          <p className="mt-5 border border-rule bg-paper-2 p-4 text-xs leading-6 text-ink-2">
            این صفحه یک دادهٔ نمایشی است. اطلاعات محصول، ادعاهای درمانی و دیدگاه‌ها برای ارزیابی فنی ساخته شده‌اند و مبنای خرید واقعی نیستند.
          </p>
        </div>
      </div>

      <section className="border-y border-rule bg-paper-2 section-tight" id="ritual">
        <div className="container grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div>
            <Sparkles className="h-6 w-6 text-accent" strokeWidth={1.3} aria-hidden />
            <h2 className="mt-4 text-3xl">در کنار هم</h2>
            <p className="mt-3 max-w-sm text-sm leading-7 text-ink-2">این محصول بخشی از یک روتین است. ترکیبش را با محصولات هم‌خانواده ببینید.</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {product.collections.map((collection) => (
                <Link key={collection.slug} href={`/collections/${collection.slug}`} className="btn btn-sm">{collection.title}</Link>
              ))}
            </div>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <p className="label">مواد کلیدی</p>
              <ul className="mt-3 space-y-2 text-sm">
                {product.ingredients.slice(0, 4).map((ingredient) => (
                  <li key={ingredient.id} className="border-b border-rule py-2">
                    {ingredient.name}
                    {ingredient.note ? <span className="ms-2 text-xs text-muted">{ingredient.note}</span> : null}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="label">مناسب برای</p>
              <p className="mt-3 text-sm leading-7 text-ink-2">
                {product.purposes.join("، ")}
              </p>
              <p className="mt-3 text-xs leading-6 text-muted">
                {product.skinTypes.includes("ALL")
                  ? "همهٔ انواع پوست"
                  : product.skinTypes.map((type) => SKIN_TYPE_LABELS[type] ?? type).join("، ")}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="reviews">
        <div className="container">
          <div className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
            <div>
              <h2 className="text-3xl">دیدگاه‌ها</h2>
              {product.ratingCount > 0 ? (
                <div className="mt-4">
                  <p className="num font-display text-5xl text-ink">{product.ratingAverage.toFixed(1)}</p>
                  <Rating value={product.ratingAverage} count={product.ratingCount} showCount={false} className="mt-2" />
                  <p className="mt-2 text-xs text-muted">از {product.ratingCount} دیدگاه تأییدشده</p>
                </div>
              ) : (
                <p className="mt-3 text-sm text-ink-2">هنوز دیدگاهی ثبت نشده است.</p>
              )}
              <p className="mt-5 max-w-xs text-xs leading-6 text-muted">دیدگاه‌های دارای برچسب «نمایشی» داده نمونه‌اند و واقعی نیستند. دیدگاه‌های تازه پس از بازبینی منتشر می‌شوند.</p>

              <div className="mt-6">
                {user ? (
                  <ReviewForm
                    productId={product.id}
                    productSlug={product.slug}
                    initial={ownReview ? { rating: ownReview.rating, title: ownReview.title, body: ownReview.body, isApproved: ownReview.isApproved } : null}
                  />
                ) : (
                  <div className="border border-rule bg-card p-5">
                    <p className="text-sm">برای نوشتن دیدگاه وارد حساب شوید.</p>
                    <Link href={`/auth/login?next=/product/${product.slug}`} className="btn btn-sm mt-4">ورود به حساب</Link>
                  </div>
                )}
              </div>
            </div>

            <div>
              {product.reviews.length === 0 ? (
                <p className="border-t border-ink pt-6 text-sm text-muted">هنوز دیدگاه تأییدشده‌ای برای این محصول وجود ندارد.</p>
              ) : (
                <ul className="border-t border-ink">
                  {product.reviews.map((review) => (
                    <li key={review.id} className="border-b border-rule py-6">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="text-sm">{review.user.name}</span>
                          <Rating value={review.rating} showCount={false} />
                        </div>
                        <div className="flex items-center gap-3">
                          {review.isDemo ? <span className="badge">دیدگاه نمایشی</span> : null}
                          <time dateTime={review.createdAt.toISOString()} className="text-xs text-muted">{formatDate(review.createdAt)}</time>
                        </div>
                      </div>
                      {review.title ? <h3 className="mt-2 text-base font-medium">{review.title}</h3> : null}
                      <p className="mt-1 text-sm leading-7 text-ink-2">{review.body}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>

      {related.length > 0 ? (
        <section className="border-t border-rule section-tight">
          <div className="container">
            <div className="mb-8 flex items-end justify-between gap-4">
              <h2 className="text-3xl">هم‌خانواده</h2>
              <Link href={`/category/${product.category.slug}`} className="link-quiet text-sm">همهٔ {product.category.name}</Link>
            </div>
            <div className="grid grid-cols-1 gap-x-4 gap-y-10 min-[420px]:grid-cols-2 sm:gap-x-6 lg:grid-cols-4">
              {related.map((item) => <ProductCard key={item.id} product={item} />)}
            </div>
          </div>
        </section>
      ) : null}

      <RecentlyViewed
        current={{
          slug: product.slug,
          name: product.name,
          brand: product.brand.name,
          price,
          image: product.images[0]?.url ?? "/images/products/serum-vitamin-c.jpg",
          imageAlt: product.images[0]?.alt ?? product.name,
        }}
      />
    </>
  );
}
