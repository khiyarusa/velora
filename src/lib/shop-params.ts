import { toLatinDigits } from "@/lib/text";
import { HAIR_TYPE_LABELS, SKIN_TYPE_LABELS } from "@/lib/constants";

export type RawSearchParams = Record<string, string | string[] | undefined>;

export type ParsedShopFilters = {
  q: string;
  category: string;
  brands: string[];
  skin: string;
  hair: string;
  collection: string;
  min?: number;
  max?: number;
  inStock: boolean;
  sort: string;
  page: number;
};

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export function all(value: string | string[] | undefined): string[] {
  if (!value) return [];
  return Array.isArray(value) ? value.filter(Boolean) : [value];
}

function numberParam(value: string): number | undefined {
  if (!value) return undefined;
  const numeric = Number(toLatinDigits(value).replace(/[,٬\s]/g, ""));
  return Number.isFinite(numeric) && numeric >= 0 ? numeric : undefined;
}

export function parseShopParams(searchParams: RawSearchParams, defaults: Partial<ParsedShopFilters> = {}): ParsedShopFilters {
  const page = Math.max(1, Math.floor(Number(toLatinDigits(first(searchParams.page))) || 1));
  return {
    q: first(searchParams.q).trim().slice(0, 120),
    category: defaults.category ?? first(searchParams.category),
    brands: all(searchParams.brand),
    skin: first(searchParams.skin),
    hair: first(searchParams.hair),
    collection: defaults.collection ?? first(searchParams.collection),
    min: numberParam(first(searchParams.min)),
    max: numberParam(first(searchParams.max)),
    inStock: first(searchParams.inStock) === "1",
    sort: first(searchParams.sort) || defaults.sort || "newest",
    page,
  };
}

export function buildQuery(
  base: ParsedShopFilters,
  overrides: Partial<ParsedShopFilters> & { removeBrand?: string } = {},
): string {
  const merged = { ...base, ...overrides };
  const params = new URLSearchParams();
  if (merged.q) params.set("q", merged.q);
  if (merged.category) params.set("category", merged.category);
  for (const brand of merged.brands) params.append("brand", brand);
  if (merged.skin) params.set("skin", merged.skin);
  if (merged.hair) params.set("hair", merged.hair);
  if (merged.collection) params.set("collection", merged.collection);
  if (typeof merged.min === "number") params.set("min", String(merged.min));
  if (typeof merged.max === "number") params.set("max", String(merged.max));
  if (merged.inStock) params.set("inStock", "1");
  if (merged.sort && merged.sort !== "newest") params.set("sort", merged.sort);
  if (merged.page && merged.page > 1) params.set("page", String(merged.page));
  if (overrides.removeBrand) {
    const brands = params.getAll("brand").filter((brand) => brand !== overrides.removeBrand);
    params.delete("brand");
    brands.forEach((brand) => params.append("brand", brand));
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function filterChips(base: ParsedShopFilters, facets: { categories: Array<{ name: string; slug: string }>; brands: Array<{ name: string; slug: string }>; collections: Array<{ title: string; slug: string }> }) {
  const chips: Array<{ label: string; href: string }> = [];
  if (base.q) chips.push({ label: `جست‌وجو: ${base.q}`, href: buildQuery(base, { q: "", page: 1 }) });
  if (base.category) {
    const category = facets.categories.find((item) => item.slug === base.category);
    if (category) chips.push({ label: category.name, href: buildQuery(base, { category: "", page: 1 }) });
  }
  if (base.collection) {
    const collection = facets.collections.find((item) => item.slug === base.collection);
    if (collection) chips.push({ label: collection.title, href: buildQuery(base, { collection: "", page: 1 }) });
  }
  for (const brand of base.brands) {
    const match = facets.brands.find((item) => item.slug === brand);
    chips.push({ label: match?.name ?? brand, href: buildQuery(base, { removeBrand: brand, page: 1 }) });
  }
  if (base.skin && base.skin !== "ALL") chips.push({ label: `پوست ${SKIN_TYPE_LABELS[base.skin as keyof typeof SKIN_TYPE_LABELS] ?? base.skin}`, href: buildQuery(base, { skin: "", page: 1 }) });
  if (base.hair && base.hair !== "ALL") chips.push({ label: `مو ${HAIR_TYPE_LABELS[base.hair as keyof typeof HAIR_TYPE_LABELS] ?? base.hair}`, href: buildQuery(base, { hair: "", page: 1 }) });
  if (base.inStock) chips.push({ label: "فقط موجود", href: buildQuery(base, { inStock: false, page: 1 }) });
  if (typeof base.min === "number" || typeof base.max === "number") {
    chips.push({ label: "محدودهٔ قیمت", href: buildQuery(base, { min: undefined, max: undefined, page: 1 }) });
  }
  return chips;
}
