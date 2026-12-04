import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getFilterFacets, listProducts } from "@/lib/products";
import { parseShopParams, type RawSearchParams } from "@/lib/shop-params";
import { ShopView } from "@/components/store/shop-view";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const category = await db.category.findUnique({ where: { slug }, select: { name: true, description: true } });
  if (!category) return { title: "دسته‌بندی پیدا نشد" };
  return {
    title: category.name,
    description: category.description ?? undefined,
    alternates: { canonical: `/category/${slug}` },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<RawSearchParams>;
}) {
  const [{ slug }, raw] = await Promise.all([params, searchParams]);
  const category = await db.category.findFirst({ where: { slug, isActive: true } });
  if (!category) notFound();

  const filters = parseShopParams(raw, { category: slug });
  const [facets, result] = await Promise.all([getFilterFacets(), listProducts(filters)]);

  return (
    <ShopView
      basePath={`/category/${slug}`}
      title={category.name}
      description={category.description ?? undefined}
      filters={filters}
      facets={facets}
      result={result}
      lockedCategory
    />
  );
}
