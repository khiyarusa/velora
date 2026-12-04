import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { absoluteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories, collections, articles, pages] = await Promise.all([
    db.product.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
    db.category.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
    db.collection.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
    db.article.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true } }),
    db.page.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true } }),
  ]);

  return [
    { url: absoluteUrl("/"), lastModified: new Date(), changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/shop"), lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/collections"), lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: absoluteUrl("/journal"), lastModified: new Date(), changeFrequency: "weekly", priority: 0.7 },
    { url: absoluteUrl("/about"), lastModified: new Date(), changeFrequency: "monthly", priority: 0.6 },
    ...products.map((product) => ({ url: absoluteUrl(`/product/${product.slug}`), lastModified: product.updatedAt, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...categories.map((category) => ({ url: absoluteUrl(`/category/${category.slug}`), lastModified: category.updatedAt, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...collections.map((collection) => ({ url: absoluteUrl(`/collections/${collection.slug}`), lastModified: collection.updatedAt, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...articles.map((article) => ({ url: absoluteUrl(`/journal/${article.slug}`), lastModified: article.updatedAt, changeFrequency: "monthly" as const, priority: 0.6 })),
    ...pages.map((page) => ({ url: absoluteUrl(`/pages/${page.slug}`), lastModified: page.updatedAt, changeFrequency: "yearly" as const, priority: 0.4 })),
  ];
}
