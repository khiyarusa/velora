import type { Prisma, SkinType, HairType } from "@prisma/client";
import { db } from "@/lib/db";
import { normalizePersian } from "@/lib/text";

export const productCardSelect = {
  id: true,
  name: true,
  slug: true,
  subtitle: true,
  basePrice: true,
  compareAtPrice: true,
  ratingAverage: true,
  ratingCount: true,
  isFeatured: true,
  brand: { select: { name: true, slug: true } },
  category: { select: { name: true, slug: true } },
  images: { orderBy: { sortOrder: "asc" as const }, take: 1, select: { url: true, alt: true } },
  variants: {
    where: { isActive: true },
    orderBy: { sortOrder: "asc" as const },
    select: { id: true, name: true, price: true, compareAtPrice: true, stock: true },
  },
} satisfies Prisma.ProductSelect;

export type ProductCardData = Prisma.ProductGetPayload<{ select: typeof productCardSelect }>;

export function toCardData(product: ProductCardData) {
  const prices = product.variants.map((variant) => variant.price);
  const price = prices.length ? Math.min(...prices) : product.basePrice;
  const stock = product.variants.reduce((sum, variant) => sum + variant.stock, 0);
  return {
    ...product,
    price,
    stock,
    image: product.images[0]?.url ?? "/images/products/serum-vitamin-c.jpg",
    imageAlt: product.images[0]?.alt ?? product.name,
    inStock: stock > 0,
    multipleVariants: product.variants.length > 1,
    defaultVariant: product.variants.find((variant) => variant.stock > 0) ?? product.variants[0] ?? null,
  };
}

export type CardProduct = ReturnType<typeof toCardData>;

const sortMap: Record<string, Prisma.ProductOrderByWithRelationInput[]> = {
  newest: [{ createdAt: "desc" }],
  "price-asc": [{ basePrice: "asc" }],
  "price-desc": [{ basePrice: "desc" }],
  popular: [{ ratingCount: "desc" }, { ratingAverage: "desc" }],
  rating: [{ ratingAverage: "desc" }, { ratingCount: "desc" }],
};

export type ShopFilters = {
  q?: string;
  category?: string;
  brands?: string[];
  skin?: string;
  hair?: string;
  collection?: string;
  min?: number;
  max?: number;
  inStock?: boolean;
  sort?: string;
  page?: number;
  pageSize?: number;
};

export async function listProducts(filters: ShopFilters) {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = filters.pageSize ?? 12;

  const where: Prisma.ProductWhereInput = { isActive: true };
  const and: Prisma.ProductWhereInput[] = [];

  if (filters.q) {
    const tokens = normalizePersian(filters.q).split(" ").filter(Boolean).slice(0, 6);
    for (const token of tokens) {
      and.push({ searchText: { contains: token } });
    }
  }
  if (filters.category) where.category = { slug: filters.category, isActive: true };
  if (filters.brands?.length) where.brand = { slug: { in: filters.brands }, isActive: true };
  if (filters.skin && filters.skin !== "ALL") where.skinTypes = { has: filters.skin as SkinType };
  if (filters.hair && filters.hair !== "ALL") where.hairTypes = { has: filters.hair as HairType };
  if (filters.collection) where.collections = { some: { slug: filters.collection, isActive: true } };
  if (filters.inStock) where.variants = { some: { isActive: true, stock: { gt: 0 } } };
  if (typeof filters.min === "number" || typeof filters.max === "number") {
    where.basePrice = {
      ...(typeof filters.min === "number" ? { gte: filters.min } : {}),
      ...(typeof filters.max === "number" ? { lte: filters.max } : {}),
    };
  }
  if (and.length) where.AND = and;

  const [rows, total] = await Promise.all([
    db.product.findMany({
      where,
      select: productCardSelect,
      orderBy: sortMap[filters.sort ?? "newest"] ?? sortMap.newest,
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.product.count({ where }),
  ]);

  return {
    products: rows.map(toCardData),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getFeaturedProducts(take = 4) {
  const rows = await db.product.findMany({
    where: { isActive: true, isFeatured: true },
    select: productCardSelect,
    orderBy: [{ ratingCount: "desc" }, { createdAt: "desc" }],
    take,
  });
  return rows.map(toCardData);
}

export async function getNewArrivals(take = 8) {
  const rows = await db.product.findMany({
    where: { isActive: true },
    select: productCardSelect,
    orderBy: { createdAt: "desc" },
    take,
  });
  return rows.map(toCardData);
}

export async function getBestSellers(take = 8) {
  const rows = await db.product.findMany({
    where: { isActive: true, variants: { some: { isActive: true, stock: { gt: 0 } } } },
    select: productCardSelect,
    orderBy: [{ ratingCount: "desc" }, { ratingAverage: "desc" }, { createdAt: "desc" }],
    take,
  });
  return rows.map(toCardData);
}

export async function getProductBySlug(slug: string) {
  return db.product.findFirst({
    where: { slug, isActive: true },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
      ingredients: { orderBy: { sortOrder: "asc" } },
      attributes: { orderBy: { sortOrder: "asc" } },
      brand: true,
      category: true,
      collections: { where: { isActive: true }, select: { title: true, slug: true } },
      reviews: {
        where: { isApproved: true },
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });
}

export async function getRelatedProducts(productId: string, categoryId: string, take = 4) {
  const rows = await db.product.findMany({
    where: { isActive: true, categoryId, id: { not: productId } },
    select: productCardSelect,
    orderBy: [{ isFeatured: "desc" }, { ratingCount: "desc" }],
    take,
  });
  return rows.map(toCardData);
}

export async function getFilterFacets() {
  const [categories, brands, collections] = await Promise.all([
    db.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { name: true, slug: true } }),
    db.brand.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { name: true, slug: true } }),
    db.collection.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { title: true, slug: true, kind: true } }),
  ]);
  return { categories, brands, collections };
}
