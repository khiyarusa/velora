import Link from "next/link";
import { Plus } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getStorePromotions, priceVariant } from "@/lib/promotions";
import { formatDate, toPersianDigits } from "@/lib/text";
import { PRODUCT_STATUS_LABELS } from "@/lib/constants";
import { Pagination } from "@/components/ui/pagination";
import { Alert } from "@/components/ui/primitives";
import { ProductsTable, type AdminProductRow } from "@/components/admin/products-table";
import { adminPath } from "@/lib/admin-path";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 15;

function buildHref(params: Record<string, string | undefined>, overrides: Record<string, string | undefined>) {
  const merged = { ...params, ...overrides };
  const query = new URLSearchParams();
  Object.entries(merged).forEach(([key, value]) => { if (value) query.set(key, value); });
  const qs = query.toString();
  return adminPath(`/products${qs ? `?${qs}` : ""}`);
}

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; stock?: string; category?: string; label?: string; sort?: string; page?: string; save?: string; error?: string }>;
}) {
  const raw = await searchParams;
  const q = raw.q?.trim() ?? "";
  const status = raw.status ?? "";
  const stock = raw.stock ?? "";
  const category = raw.category ?? "";
  const label = raw.label ?? "";
  const sort = raw.sort ?? "updated";
  const page = Math.max(1, Number(raw.page) || 1);

  const where: Prisma.ProductWhereInput = {
    ...(q ? { OR: [{ name: { contains: q } }, { slug: { contains: q } }, { sku: { contains: q } }, { searchText: { contains: q } }] } : {}),
    ...(status ? { status: status as never } : {}),
    ...(category ? { categoryId: category } : {}),
    ...(label ? { labelAssignments: { some: { labelId: label } } } : {}),
    ...(stock === "out" ? { variants: { some: { stock: { lte: 0 } } } } : {}),
    ...(stock === "low" ? { variants: { some: { stock: { gt: 0, lte: 5 } } } } : {}),
    ...(stock === "in" ? { variants: { some: { stock: { gt: 0 } } } } : {}),
  };

  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    sort === "price" ? [{ basePrice: "asc" }]
      : sort === "stock" ? [{ variants: { _count: "desc" } }]
        : sort === "name" ? [{ name: "asc" }]
          : [{ updatedAt: "desc" }];

  const [products, total, categories, labels, promotions] = await Promise.all([
    db.product.findMany({
      where,
      orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        category: { select: { name: true, parentId: true } },
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { id: true, sku: true, price: true, compareAtPrice: true, stock: true, imageUrl: true } },
        labelAssignments: { include: { label: true }, orderBy: { label: { sortOrder: "asc" } } },
      },
    }),
    db.product.count({ where }),
    db.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    db.productLabel.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    getStorePromotions(),
  ]);

  const rows: AdminProductRow[] = products.map((product) => {
    const priced = product.variants.map((variant) => ({ variant, pricing: priceVariant({ ...product, categoryParentId: product.category.parentId }, variant, promotions) }));
    const regularPrice = priced.length ? Math.min(...priced.map((row) => row.variant.price)) : product.basePrice;
    const salePrice = priced.length ? Math.min(...priced.map((row) => row.pricing.price)) : product.basePrice;
    const stockTotal = product.variants.reduce((sum, variant) => sum + variant.stock, 0);
    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      sku: product.sku ?? product.variants[0]?.sku ?? "—",
      image: product.images[0]?.url ?? null,
      category: product.category.name,
      regularPrice,
      salePrice: salePrice < regularPrice ? salePrice : null,
      stock: stockTotal,
      lowStock: stockTotal > 0 && stockTotal <= product.lowStockThreshold,
      status: product.status,
      labels: product.labelAssignments.map((assignment) => assignment.label).filter((item) => item.isActive),
      variants: product.variants.length,
      updatedAt: formatDate(product.updatedAt),
    };
  });

  const params = { q: raw.q, status: raw.status, stock: raw.stock, category: raw.category, label: raw.label, sort: raw.sort };
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl">محصولات</h1>
          <p className="mt-1 text-xs text-muted">{toPersianDigits(total)} محصول • {toPersianDigits(products.filter((product) => product.status === "DRAFT").length)} پیش‌نویس در این صفحه</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={adminPath("/inventory")} className="btn btn-sm">موجودی</Link>
          <Link href={adminPath("/products/new")} className="btn btn-sm btn-primary"><Plus className="h-4 w-4" /> محصول جدید</Link>
        </div>
      </div>

      {raw.save ? <Alert tone="success">{raw.save === "created" ? "محصول ساخته شد." : "محصول به‌روزرسانی شد."}</Alert> : null}
      {raw.error ? <Alert tone="danger">{raw.error}</Alert> : null}

      <form method="get" className="grid gap-2 panel p-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.7fr_0.7fr_0.7fr_0.7fr_auto]">
        <input name="q" defaultValue={q} placeholder="جست‌وجوی نام، نامک یا SKU" className="input h-10 min-h-10" />
        <select name="status" defaultValue={status} className="select h-10 min-h-10 text-xs" aria-label="وضعیت">
          <option value="">همهٔ وضعیت‌ها</option>
          {Object.entries(PRODUCT_STATUS_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <select name="stock" defaultValue={stock} className="select h-10 min-h-10 text-xs" aria-label="موجودی">
          <option value="">همهٔ موجودی‌ها</option>
          <option value="in">موجود</option>
          <option value="low">کم‌موجود</option>
          <option value="out">ناموجود</option>
        </select>
        <select name="category" defaultValue={category} className="select h-10 min-h-10 text-xs" aria-label="دسته‌بندی">
          <option value="">همهٔ دسته‌ها</option>
          {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <select name="label" defaultValue={label} className="select h-10 min-h-10 text-xs" aria-label="برچسب">
          <option value="">همهٔ برچسب‌ها</option>
          {labels.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <div className="flex gap-2">
          <select name="sort" defaultValue={sort} className="select h-10 min-h-10 w-32 text-xs" aria-label="مرتب‌سازی">
            <option value="updated">آخرین ویرایش</option>
            <option value="name">نام</option>
            <option value="price">قیمت</option>
            <option value="stock">تنوع‌ها</option>
          </select>
          <button type="submit" className="btn btn-sm">فیلتر</button>
        </div>
      </form>

      <ProductsTable products={rows} categories={categories} labels={labels} basePath={adminPath("")} />

      <Pagination page={page} totalPages={totalPages} buildHref={(nextPage) => buildHref(params, { page: String(nextPage) })} />
    </div>
  );
}
