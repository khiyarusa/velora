import Link from "next/link";
import { SlidersHorizontal, X } from "lucide-react";
import type { CardProduct } from "@/lib/products";
import { buildQuery, filterChips, type ParsedShopFilters } from "@/lib/shop-params";
import { HAIR_TYPE_LABELS, SKIN_TYPE_LABELS } from "@/lib/constants";
import { toPersianDigits } from "@/lib/text";
import { ProductCard } from "@/components/store/product-card";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/primitives";
import { SortSelect } from "@/components/store/sort-select";

type Facets = {
  categories: Array<{ name: string; slug: string }>;
  brands: Array<{ name: string; slug: string }>;
  collections: Array<{ title: string; slug: string; kind: string }>;
};

export function ShopView({
  title,
  description,
  basePath,
  filters,
  facets,
  result,
  lockedCategory,
  lockedCollection,
}: {
  title: string;
  description?: string;
  basePath: string;
  filters: ParsedShopFilters;
  facets: Facets;
  result: { products: CardProduct[]; total: number; page: number; totalPages: number; pageSize: number };
  lockedCategory?: boolean;
  lockedCollection?: boolean;
}) {
  const chips = filterChips(filters, facets);
  const search = buildQuery(filters, { page: 1 });

  return (
    <div className="container py-10 sm:py-14">
      <div className="grid gap-10 lg:grid-cols-[260px_1fr] lg:gap-12">
        <aside className="lg:sticky lg:top-28 lg:self-start" aria-label="فیلترها">
          <div className="hidden lg:block">
            <div className="flex items-center justify-between">
              <h2 className="text-lg">فیلترها</h2>
              {chips.length > 0 ? <Link href={basePath} className="text-xs text-muted hover:text-danger">پاک کردن</Link> : null}
            </div>
            <FilterForm filters={filters} facets={facets} basePath={basePath} lockedCategory={lockedCategory} lockedCollection={lockedCollection} prefix="desktop" />
          </div>

          <details className="border border-rule lg:hidden">
            <summary className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="flex items-center gap-2"><SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} /> فیلترها</span>
              <span className="text-xs text-muted">{toPersianDigits(result.total)} محصول</span>
            </summary>
            <div className="border-t border-rule p-4">
              <FilterForm filters={filters} facets={facets} basePath={basePath} lockedCategory={lockedCategory} lockedCollection={lockedCollection} prefix="mobile" />
            </div>
          </details>
        </aside>

        <div className="min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-5">
            <div>
              <h1 className="text-3xl sm:text-4xl">{title}</h1>
              {description ? <p className="mt-2 max-w-2xl text-sm text-ink-2">{description}</p> : null}
            </div>
            <form action={basePath} method="get" className="flex w-full items-center gap-2 sm:w-auto">
              {filters.category && !lockedCategory ? <input type="hidden" name="category" value={filters.category} /> : null}
              {filters.collection && !lockedCollection ? <input type="hidden" name="collection" value={filters.collection} /> : null}
              <label htmlFor="shop-search" className="sr-only">جست‌وجو</label>
              <input id="shop-search" name="q" defaultValue={filters.q} placeholder="جست‌وجو در این محصولات" className="input h-10 min-h-10 w-full sm:w-64" />
              <button type="submit" className="btn btn-sm shrink-0">جست‌وجو</button>
            </form>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted">
              {toPersianDigits(result.total)} محصول
              {filters.q ? <> برای «{filters.q}»</> : null}
            </p>
            <SortSelect initial={filters.sort} basePath={basePath} search={search} />
          </div>

          {chips.length > 0 ? (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {chips.map((chip) => (
                <Link key={`${chip.label}-${chip.href}`} href={`${basePath}${chip.href}`} className="badge gap-1.5 hover:border-ink">
                  {chip.label}
                  <X className="h-3 w-3" aria-hidden />
                </Link>
              ))}
              <Link href={basePath} className="text-xs text-muted underline underline-offset-4 hover:text-danger">پاک کردن همه</Link>
            </div>
          ) : null}

          {result.products.length === 0 ? (
            <EmptyState
              className="mt-8"
              title="محصولی با این فیلترها پیدا نشد"
              description="فیلترها را ساده‌تر کنید یا از همهٔ محصولات شروع کنید."
              action={<Link href="/shop" className="btn btn-sm">دیدن همهٔ محصولات</Link>}
            />
          ) : (
            <>
              <div className="mt-7 grid grid-cols-1 gap-x-4 gap-y-10 min-[420px]:grid-cols-2 sm:gap-x-6 lg:grid-cols-3">
                {result.products.map((product, index) => (
                  <ProductCard key={product.id} product={product} priority={index < 3} />
                ))}
              </div>
              <Pagination
                className="mt-14"
                page={result.page}
                totalPages={result.totalPages}
                buildHref={(page) => `${basePath}${buildQuery(filters, { page })}`}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function FilterForm({
  filters,
  facets,
  basePath,
  lockedCategory,
  lockedCollection,
  prefix,
}: {
  filters: ParsedShopFilters;
  facets: Facets;
  basePath: string;
  lockedCategory?: boolean;
  lockedCollection?: boolean;
  prefix: string;
}) {
  return (
    <form action={basePath} method="get" className="mt-5 grid gap-6 lg:mt-6">
      {filters.q ? <input type="hidden" name="q" value={filters.q} /> : null}
      {filters.sort && filters.sort !== "newest" ? <input type="hidden" name="sort" value={filters.sort} /> : null}

      {!lockedCategory ? (
        <fieldset>
          <legend className="mb-2 text-xs text-muted">دسته‌بندی</legend>
          <select name="category" defaultValue={filters.category} className="select h-10 min-h-10 text-xs">
            <option value="">همهٔ دسته‌ها</option>
            {facets.categories.map((category) => (
              <option key={category.slug} value={category.slug}>{category.name}</option>
            ))}
          </select>
        </fieldset>
      ) : (
        <input type="hidden" name="category" value={filters.category} />
      )}

      {!lockedCollection ? (
        <fieldset>
          <legend className="mb-2 text-xs text-muted">کالکسیون</legend>
          <select name="collection" defaultValue={filters.collection} className="select h-10 min-h-10 text-xs">
            <option value="">همهٔ کالکسیون‌ها</option>
            {facets.collections.filter((collection) => collection.kind !== "EDITORIAL").map((collection) => (
              <option key={collection.slug} value={collection.slug}>{collection.title}</option>
            ))}
          </select>
        </fieldset>
      ) : (
        <input type="hidden" name="collection" value={filters.collection} />
      )}

      <fieldset>
        <legend className="mb-2 text-xs text-muted">برند</legend>
        <div className="grid gap-2">
          {facets.brands.map((brand) => (
            <label key={brand.slug} className="flex items-center gap-2 text-xs">
              <input type="checkbox" name="brand" value={brand.slug} defaultChecked={filters.brands.includes(brand.slug)} className="checkbox" />
              {brand.name}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <fieldset>
          <legend className="mb-2 text-xs text-muted">نوع پوست</legend>
          <select name="skin" defaultValue={filters.skin} className="select h-10 min-h-10 text-xs">
            <option value="">همه</option>
            {Object.entries(SKIN_TYPE_LABELS).filter(([key]) => key !== "ALL").map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-xs text-muted">نوع مو</legend>
          <select name="hair" defaultValue={filters.hair} className="select h-10 min-h-10 text-xs">
            <option value="">همه</option>
            {Object.entries(HAIR_TYPE_LABELS).filter(([key]) => key !== "ALL").map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </fieldset>
      </div>

      <fieldset>
        <legend className="mb-2 text-xs text-muted">محدودهٔ قیمت (تومان)</legend>
        <div className="flex items-center gap-2">
          <label htmlFor={`${prefix}-min`} className="sr-only">از</label>
          <input id={`${prefix}-min`} name="min" type="number" min={0} step={10000} defaultValue={filters.min} placeholder="از" className="input h-10 min-h-10 text-xs" dir="ltr" />
          <span className="text-muted">تا</span>
          <label htmlFor={`${prefix}-max`} className="sr-only">تا</label>
          <input id={`${prefix}-max`} name="max" type="number" min={0} step={10000} defaultValue={filters.max} placeholder="تا" className="input h-10 min-h-10 text-xs" dir="ltr" />
        </div>
      </fieldset>

      <label className="flex items-center gap-2 text-xs">
        <input type="checkbox" name="inStock" value="1" defaultChecked={filters.inStock} className="checkbox" />
        فقط محصولات موجود
      </label>

      <div className="flex gap-2">
        <button type="submit" className="btn btn-sm flex-1">اعمال فیلترها</button>
        <Link href={basePath} className="btn btn-sm btn-ghost">پاک کردن</Link>
      </div>
    </form>
  );
}
