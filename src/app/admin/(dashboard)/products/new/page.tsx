import { db } from "@/lib/db";
import { ProductForm } from "@/components/admin/product-form";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const [categories, brands, collections] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    db.brand.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.collection.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, title: true } }),
  ]);

  return (
    <ProductForm
      categories={categories}
      brands={brands}
      collections={collections}
      initial={{
        name: "",
        slug: "",
        subtitle: "",
        description: "",
        howToUse: "",
        ingredientsText: "",
        warnings: "",
        manufacturer: "",
        countryOfOrigin: "ایران",
        purposes: "",
        seoTitle: "",
        seoDescription: "",
        isActive: true,
        isFeatured: false,
        skinTypes: ["ALL"],
        hairTypes: ["ALL"],
        collectionIds: [],
        variants: [{ name: "", sku: `VL-${Date.now().toString().slice(-8)}`, price: 0, compareAtPrice: null, stock: 0, isActive: true }],
        images: [{ url: "/images/products/serum-vitamin-c.jpg", alt: "تصویر نمونهٔ محصول" }],
        ingredients: [],
        attributes: [],
        categoryId: categories[0]?.id ?? "",
        brandId: brands[0]?.id ?? "",
      }}
    />
  );
}
