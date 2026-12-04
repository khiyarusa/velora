import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getFilterFacets, listProducts } from "@/lib/products";
import { parseShopParams, type RawSearchParams } from "@/lib/shop-params";
import { ShopView } from "@/components/store/shop-view";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const collection = await db.collection.findUnique({ where: { slug }, select: { title: true, description: true } });
  if (!collection) return { title: "کالکسیون پیدا نشد" };
  return {
    title: collection.title,
    description: collection.description ?? undefined,
    alternates: { canonical: `/collections/${slug}` },
  };
}

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<RawSearchParams>;
}) {
  const [{ slug }, raw] = await Promise.all([params, searchParams]);
  const collection = await db.collection.findFirst({ where: { slug, isActive: true } });
  if (!collection) notFound();

  const filters = parseShopParams(raw, { collection: slug });
  const [facets, result] = await Promise.all([getFilterFacets(), listProducts(filters)]);

  return (
    <ShopView
      basePath={`/collections/${slug}`}
      title={collection.title}
      description={collection.description ?? undefined}
      filters={filters}
      facets={facets}
      result={result}
      lockedCollection
    />
  );
}
