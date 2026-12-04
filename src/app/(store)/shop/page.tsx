import type { Metadata } from "next";
import { getFilterFacets, listProducts } from "@/lib/products";
import { parseShopParams, type RawSearchParams } from "@/lib/shop-params";
import { ShopView } from "@/components/store/shop-view";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: { searchParams: Promise<RawSearchParams> }): Promise<Metadata> {
  const params = await searchParams;
  const q = Array.isArray(params.q) ? params.q[0] : params.q;
  return {
    title: q ? `جست‌وجو برای ${q}` : "فروشگاه",
    description: "همهٔ محصولات مراقبت پوست، مو، بدن، آرایش و عطر ولورا.",
    alternates: { canonical: "/shop" },
  };
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const raw = await searchParams;
  const filters = parseShopParams(raw);
  const [facets, result] = await Promise.all([getFilterFacets(), listProducts(filters)]);

  return (
    <ShopView
      basePath="/shop"
      title={filters.q ? "نتیجهٔ جست‌وجو" : "همهٔ محصولات"}
      description={
        filters.q
          ? `محصولاتی که با «${filters.q}» هم‌خوانی دارند.`
          : "از پاک‌سازی و آبرسانی تا آرایش و عطر؛ فیلترها را برای پیدا کردن انتخاب درست به کار ببرید."
      }
      filters={filters}
      facets={facets}
      result={result}
    />
  );
}
