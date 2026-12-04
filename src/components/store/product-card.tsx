import Link from "next/link";
import Image from "next/image";
import type { CardProduct } from "@/lib/products";
import { Price, Rating } from "@/components/ui/price";
import { QuickAdd } from "@/components/store/quick-add";

export function ProductCard({ product, priority = false }: { product: CardProduct; priority?: boolean }) {
  return (
    <article className="group flex min-w-0 flex-col">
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
            <span className="absolute inset-x-3 bottom-3 bg-paper/95 px-3 py-2 text-center text-xs text-ink-2">ناموجود</span>
          ) : null}
          {product.compareAtPrice && product.compareAtPrice > product.price ? (
            <span className="badge badge-accent absolute end-3 top-3">تخفیف</span>
          ) : null}
          {product.labels.length > 0 ? (
            <span className="absolute bottom-3 start-3 flex flex-wrap gap-1">
              {product.labels.slice(0, 2).map((label) => (
                <span key={label.id} className="badge border-0 text-[10px]" style={{ backgroundColor: label.color, color: label.textColor }}>{label.name}</span>
              ))}
            </span>
          ) : null}
          {product.lowStock ? <span className="absolute bottom-3 end-3 bg-paper/95 px-2 py-1 text-[10px] text-accent">آخرین موجودی</span> : null}
        </Link>
      </div>
      <div className="flex flex-1 flex-col pt-4">
        <h3 className="product-title">
          <Link href={`/product/${product.slug}`} className="hover:text-accent">{product.name}</Link>
        </h3>
        <p className="mt-1 text-[11px] text-muted">{product.brand.name}</p>
        {product.subtitle ? <p className="mt-1 line-clamp-2 text-xs leading-6 text-muted">{product.subtitle}</p> : null}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <Price price={product.price} compareAtPrice={product.compareAtPrice} size="sm" />
          {product.ratingCount > 0 ? <Rating value={product.ratingAverage} count={product.ratingCount} /> : null}
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-rule/70 pt-3">
          <span className="text-[11px] text-muted">
            {product.variants.length > 1 ? `${product.variants.length} گزینه` : product.variants[0]?.name ?? ""}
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
