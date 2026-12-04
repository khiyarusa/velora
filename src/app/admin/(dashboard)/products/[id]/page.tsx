import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ProductForm } from "@/components/admin/product-form";

export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product, categories, brands, collections, labels] = await Promise.all([
    db.product.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        variants: { orderBy: { sortOrder: "asc" } },
        ingredients: { orderBy: { sortOrder: "asc" } },
        attributes: { orderBy: { sortOrder: "asc" } },
        collections: { select: { id: true } },
      labelAssignments: { select: { labelId: true } },
      },
    }),
    db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    db.brand.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.collection.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, title: true } }),
    db.productLabel.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, color: true, textColor: true } }),
  ]);
  if (!product) notFound();

  return (
    <ProductForm
      categories={categories}
      brands={brands}
      collections={collections}
      labels={labels}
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
        status: product.status,
        barcode: product.barcode ?? "",
        lowStockThreshold: product.lowStockThreshold,
        tags: product.tags.join("، "),
        isFeatured: product.isFeatured,
        skinTypes: product.skinTypes,
        hairTypes: product.hairTypes,
        collectionIds: product.collections.map((collection) => collection.id),
        labelIds: product.labelAssignments.map((assignment) => assignment.labelId),
        variants: product.variants.map((variant) => ({
          id: variant.id,
          name: variant.name,
          sku: variant.sku,
          price: variant.price,
          compareAtPrice: variant.compareAtPrice,
          stock: variant.stock,
          imageUrl: variant.imageUrl,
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
