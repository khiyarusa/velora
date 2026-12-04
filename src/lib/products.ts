import type { Prisma, SkinType, HairType } from "@prisma/client";
import { db } from "@/lib/db";
import { normalizePersian } from "@/lib/text";
import { getStorePromotions, priceVariant, type Promotion } from "@/lib/promotions";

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
  categoryId: true,
  status: true,
  tags: true,
  lowStockThreshold: true,
  brand: { select: { name: true, slug: true } },
  category: { select: { name: true, slug: true, parentId: true } },
  images: { orderBy: { sortOrder: "asc" as const }, take: 1, select: { url: true, alt: true } },
  labelAssignments: {
    include: { label: true },
    orderBy: { label: { sortOrder: "asc" as const } },
  },
  variants: {
    where: { isActive: true },
    orderBy: { sortOrder: "asc" as const },
    select: { id: true, name: true, price: true, compareAtPrice: true, stock: true, imageUrl: true },
  },
} satisfies Prisma.ProductSelect;

export type ProductCardData = Prisma.ProductGetPayload<{ select: typeof productCardSelect }>;

export function toCardData(product: ProductCardData, promotions: Promotion[] = []) {
  const priced = product.variants.map((variant) => ({ ...variant, pricing: priceVariant({ ...product, categoryParentId: product.category.parentId }, variant, promotions) }));
  const inStockVariants = priced.filter((variant) => variant.stock > 0);
  const pool = inStockVariants.length ? inStockVariants : priced;
  const chosen = [...pool].sort((a, b) => a.pricing.price - b.pricing.price)[0] ?? null;
  const price = chosen?.pricing.price ?? product.basePrice;
  const stock = product.variants.reduce((sum, variant) => sum + variant.stock, 0);
  return {
    ...product,
    price,
    originalPrice: chosen?.pricing.originalPrice ?? product.basePrice,
    compareAtPrice: chosen?.pricing.compareAtPrice ?? product.compareAtPrice,
    promotion: chosen?.pricing.promotion ?? null,
    labels: product.labelAssignments.map((assignment) => assignment.label).filter((label) => label.isActive),
    stock,
    image: product.images[0]?.url ?? "/images/products/serum-vitamin-c.jpg",
    imageAlt: product.images[0]?.alt ?? product.name,
    inStock: stock > 0,
    lowStock: stock > 0 && stock <= (product.lowStockThreshold ?? 5),
    multipleVariants: product.variants.length > 1,
    defaultVariant: chosen ? { ...chosen, pricing: undefined } : null,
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

  const where: Prisma.ProductWhereInput = { isActive: true, status: "ACTIVE" };
  const and: Prisma.ProductWhereInput[] = [];

  if (filters.q) {
    const tokens = normalizePersian(filters.q).split(" ").filter(Boolean).slice(0, 6);
    for (const token of tokens) {
      and.push({ searchText: { contains: token } });
    }
  }
  if (filters.category) {
    const category = await db.category.findFirst({
      where: { slug: filters.category, isActive: true },
      select: { id: true, children: { select: { id: true } } },
    });
    if (category) where.categoryId = { in: [category.id, ...category.children.map((child) => child.id)] };
  }
  if (filters.brands?.length) where.brand = { slug: { in: filters.brands }, isActive: true };
  if (filters.skin && filters.skin !== "ALL") where.skinTypes = { has: filters.skin as SkinType };
  if (filters.hair && filters.hair !== "ALL") where.hairTypes = { has: filters.hair as HairType };
  if (filters.collection) where.collections = { some: { slug: filters.collection, isActive: true } };
  if (filters.inStock) where.variants = { some: { isActive: true, stock: { gt: 0 } } };
  if (and.length) where.AND = and;

  const promotions = await getStorePromotions();
  const rows = await db.product.findMany({
    where,
    select: productCardSelect,
    orderBy: sortMap[filters.sort ?? "newest"] ?? sortMap.newest,
    take: 500,
  });
  let cards = rows.map((row) => toCardData(row, promotions));
  if (typeof filters.min === "number") cards = cards.filter((card) => card.price >= filters.min!);
  if (typeof filters.max === "number") cards = cards.filter((card) => card.price <= filters.max!);
  if (filters.sort === "price-asc") cards.sort((a, b) => a.price - b.price);
  if (filters.sort === "price-desc") cards.sort((a, b) => b.price - a.price);
  const total = cards.length;
  const products = cards.slice((page - 1) * pageSize, page * pageSize);

  return {
    products,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getFeaturedProducts(take = 4) {
  const rows = await db.product.findMany({
    where: { isActive: true, status: "ACTIVE", isFeatured: true },
    select: productCardSelect,
    orderBy: [{ ratingCount: "desc" }, { createdAt: "desc" }],
    take,
  });
  const promotions = await getStorePromotions();
  return rows.map((row) => toCardData(row, promotions));
}

export async function getNewArrivals(take = 8) {
  const rows = await db.product.findMany({
    where: { isActive: true, status: "ACTIVE" },
    select: productCardSelect,
    orderBy: { createdAt: "desc" },
    take,
  });
  const promotions = await getStorePromotions();
  return rows.map((row) => toCardData(row, promotions));
}

export async function getBestSellers(take = 8) {
  const rows = await db.product.findMany({
    where: { isActive: true, status: "ACTIVE", variants: { some: { isActive: true, stock: { gt: 0 } } } },
    select: productCardSelect,
    orderBy: [{ ratingCount: "desc" }, { ratingAverage: "desc" }, { createdAt: "desc" }],
    take,
  });
  const promotions = await getStorePromotions();
  return rows.map((row) => toCardData(row, promotions));
}

export async function getProductBySlug(slug: string) {
  return db.product.findFirst({
    where: { slug, isActive: true, status: "ACTIVE" },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
      ingredients: { orderBy: { sortOrder: "asc" } },
      attributes: { orderBy: { sortOrder: "asc" } },
      brand: true,
      category: { include: { parent: { select: { name: true, slug: true } } } },
      collections: { where: { isActive: true }, select: { title: true, slug: true } },
      labelAssignments: { include: { label: true }, orderBy: { label: { sortOrder: "asc" } } },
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
  const category = await db.category.findUnique({ where: { id: categoryId }, select: { parentId: true } });
  const siblingIds = category?.parentId
    ? (await db.category.findMany({ where: { parentId: category.parentId }, select: { id: true } })).map((row) => row.id)
    : [];
  const categoryIds = [categoryId, ...siblingIds].filter((value, index, all) => all.indexOf(value) === index);
  const rows = await db.product.findMany({
    where: { isActive: true, status: "ACTIVE", categoryId: { in: categoryIds }, id: { not: productId } },
    select: productCardSelect,
    orderBy: [{ isFeatured: "desc" }, { ratingCount: "desc" }],
    take,
  });
  const promotions = await getStorePromotions();
  return rows.map((row) => toCardData(row, promotions));
}

export async function getFilterFacets() {
  const [categories, brands, collections] = await Promise.all([
    db.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { name: true, slug: true, parentId: true } }),
    db.brand.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { name: true, slug: true } }),
    db.collection.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { title: true, slug: true, kind: true } }),
  ]);
  return { categories, brands, collections };
}
