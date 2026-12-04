import Link from "next/link";
import Image from "next/image";
import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { formatToman, toPersianDigits } from "@/lib/text";
import { Alert } from "@/components/ui/primitives";
import { ArchiveProductButton } from "@/components/admin/archive-product-button";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; stock?: string; save?: string; error?: string }>;
}) {
  const { q = "", status = "", stock = "", save, error } = await searchParams;
  const products = await db.product.findMany({
    where: {
      ...(q ? { OR: [{ name: { contains: q } }, { slug: { contains: q } }, { searchText: { contains: q } }] } : {}),
      ...(status === "active" ? { isActive: true } : status === "archived" ? { isActive: false } : {}),
      ...(stock === "low" ? { variants: { some: { isActive: true, stock: { lte: 5 } } } } : {}),
    },
    include: {
      brand: { select: { name: true } },
      category: { select: { name: true } },
      images: { take: 1, orderBy: { sortOrder: "asc" } },
      variants: { select: { stock: true, price: true, isActive: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl">محصولات</h1>
          <p className="mt-1 text-xs text-muted">{toPersianDigits(products.length)} محصول در نتیجه</p>
        </div>
        <Link href="/admin/products/new" className="btn btn-sm btn-primary"><Plus className="h-4 w-4" /> محصول جدید</Link>
      </div>

      {save ? <Alert tone="success">{save === "created" ? "محصول ساخته شد." : "محصول به‌روزرسانی شد."}</Alert> : null}
      {error ? <Alert tone="danger">{error}</Alert> : null}

      <form method="get" className="flex flex-wrap items-center gap-2 border border-rule bg-card p-3">
        <input name="q" defaultValue={q} placeholder="جست‌وجوی نام یا نامک" className="input h-10 min-h-10 w-full sm:w-64" />
        <select name="status" defaultValue={status} className="select h-10 min-h-10 w-40 text-xs">
          <option value="">همهٔ وضعیت‌ها</option>
          <option value="active">فعال</option>
          <option value="archived">آرشیو</option>
        </select>
        <select name="stock" defaultValue={stock} className="select h-10 min-h-10 w-40 text-xs">
          <option value="">همهٔ موجودی‌ها</option>
          <option value="low">کم‌موجود</option>
        </select>
        <button type="submit" className="btn btn-sm">فیلتر</button>
        {q || status || stock ? <Link href="/admin/products" className="text-xs text-muted underline underline-offset-4">پاک کردن</Link> : null}
      </form>

      <div className="admin-table-wrap border border-rule bg-card">
        <table className="table min-w-[900px]">
          <thead><tr><th>محصول</th><th>دسته</th><th>قیمت پایه</th><th>موجودی</th><th>وضعیت</th><th>عملیات</th></tr></thead>
          <tbody>
            {products.map((product) => {
              const stockTotal = product.variants.reduce((sum, variant) => sum + variant.stock, 0);
              return (
                <tr key={product.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="relative h-14 w-12 shrink-0 bg-paper-2">
                        {product.images[0] ? <Image src={product.images[0].url} alt={product.images[0].alt} width={96} height={120} className="h-full w-full object-cover" /> : null}
                      </div>
                      <div className="min-w-0">
                        <Link href={`/admin/products/${product.id}`} className="block max-w-64 truncate text-sm hover:text-accent">{product.name}</Link>
                        <span className="text-[11px] text-muted">{product.brand.name} · {product.slug}</span>
                      </div>
                    </div>
                  </td>
                  <td className="text-xs text-muted">{product.category.name}</td>
                  <td className="num text-xs">{formatToman(product.basePrice)}</td>
                  <td className={stockTotal === 0 ? "text-xs text-danger" : "num text-xs"}>{toPersianDigits(stockTotal)}</td>
                  <td>
                    <div className="flex flex-col gap-1">
                      <span className={`badge ${product.isActive ? "badge-success" : "badge"}`}>{product.isActive ? "فعال" : "آرشیو"}</span>
                      {product.isFeatured ? <span className="text-[10px] text-accent">ویژه</span> : null}
                    </div>
                  </td>
                  <td>
                    <div className="flex flex-wrap items-center gap-3">
                      <Link href={`/admin/products/${product.id}`} className="text-xs underline underline-offset-4 hover:text-accent">ویرایش</Link>
                      <ArchiveProductButton id={product.id} active={product.isActive} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {products.length === 0 ? <p className="p-6 text-sm text-muted">محصولی با این فیلترها پیدا نشد.</p> : null}
      </div>
    </div>
  );
}
