import Link from "next/link";
import { db } from "@/lib/db";
import { formatDate, toPersianDigits } from "@/lib/text";
import { Alert } from "@/components/ui/primitives";
import { InventoryAdjust } from "@/components/admin/inventory-adjust";
import { adminPath } from "@/lib/admin-path";

export const dynamic = "force-dynamic";

export default async function AdminInventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; stock?: string; saved?: string }>;
}) {
  const { q = "", stock = "", saved } = await searchParams;
  const variantRows = await db.productVariant.findMany({
    where: {
      ...(q ? { OR: [{ name: { contains: q } }, { sku: { contains: q } }, { product: { name: { contains: q } } }] } : {}),
    },
    orderBy: [{ stock: "asc" }, { updatedAt: "desc" }],
    take: 300,
    include: {
      product: { select: { id: true, name: true, lowStockThreshold: true } },
      movements: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  const variants = variantRows.filter((variant) => {
    if (stock === "out") return variant.stock <= 0;
    if (stock === "low") return variant.stock > 0 && variant.stock <= (variant.product.lowStockThreshold ?? 5);
    return true;
  });

  const [totalVariants, outCount, lowCount, totalUnits, recentMovements] = await Promise.all([
    db.productVariant.count({ where: { isActive: true } }),
    db.productVariant.count({ where: { isActive: true, stock: { lte: 0 } } }),
    db.productVariant.count({ where: { isActive: true, stock: { gt: 0, lte: 5 } } }),
    db.productVariant.aggregate({ where: { isActive: true }, _sum: { stock: true } }),
    db.inventoryMovement.findMany({ orderBy: { createdAt: "desc" }, take: 12, include: { variant: { include: { product: { select: { name: true } } } } } }),
  ]);
  const movementOrderIds = [...new Set(recentMovements.map((movement) => movement.orderId).filter((value): value is string => Boolean(value)))];
  const movementOrders = movementOrderIds.length
    ? await db.order.findMany({ where: { id: { in: movementOrderIds } }, select: { id: true, number: true } })
    : [];
  const movementOrderMap = new Map(movementOrders.map((order) => [order.id, order.number]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl">انبار و موجودی</h1>
          <p className="mt-1 text-xs text-muted">موجودی در سطح تنوع محصول؛ هر تغییر با دلیل و اثر ثبت می‌شود.</p>
        </div>
        <Link href={adminPath("/products")} className="btn btn-sm">مدیریت محصولات</Link>
      </div>
      {saved ? <Alert tone="success">تغییر موجودی ثبت شد.</Alert> : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="stat"><span className="text-xs text-muted">تنوع فعال</span><strong className="num">{toPersianDigits(totalVariants)}</strong></div>
        <div className="stat"><span className="text-xs text-muted">واحدهای موجود</span><strong className="num">{toPersianDigits(totalUnits._sum.stock ?? 0)}</strong></div>
        <div className="stat"><span className="text-xs text-muted">کم‌موجود</span><strong className="num text-accent">{toPersianDigits(lowCount)}</strong></div>
        <div className="stat"><span className="text-xs text-muted">ناموجود</span><strong className="num text-danger">{toPersianDigits(outCount)}</strong></div>
      </div>

      <form method="get" className="flex flex-wrap items-center gap-2 panel p-3">
        <input name="q" defaultValue={q} placeholder="محصول، تنوع یا SKU" className="input h-10 min-h-10 w-full sm:w-72" />
        <select name="stock" defaultValue={stock} className="select h-10 min-h-10 w-40 text-xs">
          <option value="">همهٔ موجودی‌ها</option>
          <option value="low">کم‌موجود</option>
          <option value="out">ناموجود</option>
        </select>
        <button type="submit" className="btn btn-sm">فیلتر</button>
        {q || stock ? <Link href={adminPath("/inventory")} className="text-xs text-muted underline underline-offset-4">پاک کردن</Link> : null}
      </form>

      <div className="admin-table-wrap panel">
        <table className="table min-w-[840px]">
          <thead><tr><th>محصول / تنوع</th><th>SKU</th><th>موجودی</th><th>آستانه</th><th>آخرین تغییر</th><th>عملیات</th></tr></thead>
          <tbody>
            {variants.map((variant) => {
              const threshold = variant.product.lowStockThreshold ?? 5;
              const low = variant.stock > 0 && variant.stock <= threshold;
              return (
                <tr key={variant.id}>
                  <td className="text-sm">
                    <Link href={adminPath(`/products/${variant.product.id}`)} className="hover:text-accent">{variant.product.name}</Link>
                    <span className="mt-0.5 block text-[11px] text-muted">{variant.name}</span>
                  </td>
                  <td className="text-[11px]" dir="ltr">{variant.sku}</td>
                  <td>
                    <span className={`num text-sm ${variant.stock === 0 ? "text-danger" : low ? "text-accent" : ""}`}>{toPersianDigits(variant.stock)}</span>
                    {variant.stock === 0 ? <span className="ms-2 badge badge-danger">ناموجود</span> : low ? <span className="ms-2 badge badge-warning">کم‌موجود</span> : null}
                  </td>
                  <td className="num text-xs">{toPersianDigits(threshold)}</td>
                  <td className="text-[11px] text-muted">{variant.movements[0] ? formatDate(variant.movements[0].createdAt, true) : "—"}</td>
                  <td><InventoryAdjust variantId={variant.id} name={`${variant.product.name} / ${variant.name}`} stock={variant.stock} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {variants.length === 0 ? <p className="p-6 text-sm text-muted">تنوعی با این فیلترها پیدا نشد.</p> : null}
      </div>

      <section className="panel">
        <div className="border-b border-rule p-5"><h2 className="text-xl">آخرین تغییرات انبار</h2></div>
        <div className="admin-table-wrap">
          <table className="table min-w-[720px]">
            <thead><tr><th>زمان</th><th>محصول</th><th>تغییر</th><th>بعد از</th><th>دلیل</th><th>سفارش</th></tr></thead>
            <tbody>
              {recentMovements.map((movement) => (
                <tr key={movement.id}>
                  <td className="text-[11px] text-muted">{formatDate(movement.createdAt, true)}</td>
                  <td className="text-xs">{movement.variant.product.name}<span className="mt-0.5 block text-[11px] text-muted">{movement.variant.name}</span></td>
                  <td className={`num text-xs ${movement.delta < 0 ? "text-danger" : "text-success"}`}>{movement.delta > 0 ? "+" : ""}{toPersianDigits(movement.delta)}</td>
                  <td className="num text-xs">{movement.stockAfter === null ? "—" : toPersianDigits(movement.stockAfter)}</td>
                  <td className="text-[11px]" dir="ltr">{movement.reason}</td>
                  <td className="text-[11px]">{movement.orderId ? movementOrderMap.get(movement.orderId) ?? "—" : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {recentMovements.length === 0 ? <p className="p-6 text-sm text-muted">هنوز تغییری ثبت نشده است.</p> : null}
        </div>
      </section>
    </div>
  );
}
