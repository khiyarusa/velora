import Link from "next/link";
import Image from "next/image";
import type { CardProduct } from "@/lib/products";
import { Price } from "@/components/ui/price";
import { QuickAdd } from "@/components/store/quick-add";
import { toPersianDigits } from "@/lib/text";

export function ProductCard({ product, priority = false }: { product: CardProduct; priority?: boolean }) {
  const discount = product.compareAtPrice && product.compareAtPrice > product.price
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
    : null;

  return (
    <article className="product-card group flex min-w-0 flex-col">
      <div className="relative">
        <Link href={`/product/${product.slug}`} className="product-media block" aria-label={product.name}>
          <Image
            src={product.image}
            alt={product.imageAlt}
            width={1200}
            height={1500}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 30vw"
            priority={priority}
            className="object-cover"
          />
          {!product.inStock ? (
            <span className="absolute inset-x-3 bottom-3 rounded-full bg-card/95 px-3 py-2 text-center text-xs text-ink-2">ناموجود</span>
          ) : (
            <span className="quick-overlay absolute inset-x-3 bottom-3 rounded-full bg-card/95 px-4 py-2.5 text-center text-xs text-ink shadow-sm">
              مشاهدهٔ محصول
            </span>
          )}
          {discount ? (
            <span className="badge badge-accent absolute end-3 top-3 border-0 text-[11px]">{toPersianDigits(discount)}٪ تخفیف</span>
          ) : null}
          {product.labels.length > 0 ? (
            <span className="absolute start-3 top-3 flex max-w-[80%] flex-wrap gap-1">
              {product.labels.slice(0, 2).map((label) => (
                <span key={label.id} className="badge border-0 text-[11px]" style={{ backgroundColor: label.color, color: label.textColor }}>{label.name}</span>
              ))}
            </span>
          ) : null}
        </Link>
      </div>

      <div className="flex flex-1 flex-col pt-4">
        <p className="text-[11px] text-muted">{product.brand.name}</p>
        <h3 className="product-title mt-1">
          <Link href={`/product/${product.slug}`} className="hover:text-accent">{product.name}</Link>
        </h3>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <Price price={product.price} compareAtPrice={product.compareAtPrice} size="sm" />
          <span className="text-[11px] text-muted">
            {product.inStock ? (product.lowStock ? `${toPersianDigits(product.stock)} عدد باقی مانده` : `${toPersianDigits(product.stock)} موجود`) : "ناموجود"}
          </span>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-rule/70 pt-3">
          <span className="text-[11px] text-muted">
            {product.variants.length > 1 ? `${toPersianDigits(product.variants.length)} گزینه` : product.variants[0]?.name ?? ""}
          </span>
          <QuickAdd
            productId={product.id}
            variantId={product.defaultVariant?.id ?? null}
            productSlug={product.slug}
            multipleVariants={product.multipleVariants}
            inStock={product.inStock}
          />
        </div>
      </div>
    </article>
  );
}
