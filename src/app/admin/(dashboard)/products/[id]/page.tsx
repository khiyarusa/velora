import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ProductForm } from "@/components/admin/product-form";

export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product, categories, brands, collections] = await Promise.all([
    db.product.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        variants: { orderBy: { sortOrder: "asc" } },
        ingredients: { orderBy: { sortOrder: "asc" } },
        attributes: { orderBy: { sortOrder: "asc" } },
        collections: { select: { id: true } },
      },
    }),
    db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    db.brand.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.collection.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, title: true } }),
  ]);
  if (!product) notFound();

  return (
    <ProductForm
      categories={categories}
      brands={brands}
      collections={collections}
      initial={{
        id: product.id,
        name: product.name,
        slug: product.slug,
        subtitle: product.subtitle ?? "",
        description: product.description,
        howToUse: product.howToUse ?? "",
        ingredientsText: product.ingredientsText ?? "",
        warnings: product.warnings ?? "",
        manufacturer: product.manufacturer ?? "",
        countryOfOrigin: product.countryOfOrigin ?? "",
        purposes: product.purposes.join("، "),
        seoTitle: product.seoTitle ?? "",
        seoDescription: product.seoDescription ?? "",
        isActive: product.isActive,
        isFeatured: product.isFeatured,
        skinTypes: product.skinTypes,
        hairTypes: product.hairTypes,
        collectionIds: product.collections.map((collection) => collection.id),
        variants: product.variants.map((variant) => ({
          id: variant.id,
          name: variant.name,
          sku: variant.sku,
          price: variant.price,
          compareAtPrice: variant.compareAtPrice,
          stock: variant.stock,
          isActive: variant.isActive,
        })),
        images: product.images.map((image) => ({ url: image.url, alt: image.alt })),
        ingredients: product.ingredients.map((ingredient) => ({ name: ingredient.name, note: ingredient.note ?? "" })),
        attributes: product.attributes.map((attribute) => ({ label: attribute.label, value: attribute.value })),
        categoryId: product.categoryId,
        brandId: product.brandId,
      }}
    />
  );
}
