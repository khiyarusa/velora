import Link from "next/link";
import { db } from "@/lib/db";
import { formatDate, formatToman, toPersianDigits } from "@/lib/text";
import { ORDER_STATUS_LABELS, ORDER_STATUS_TONE } from "@/lib/constants";
import { adminPath } from "@/lib/admin-path";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { q = "", status = "" } = await searchParams;
  const orders = await db.order.findMany({
    where: {
      ...(q ? { OR: [{ number: { contains: q } }, { email: { contains: q } }, { shippingName: { contains: q } }] } : {}),
      ...(status ? { status: status as never } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { _count: { select: { items: true } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl">سفارش‌ها</h1>
          <p className="mt-1 text-xs text-muted">{toPersianDigits(orders.length)} سفارش در نتیجه</p>
        </div>
      </div>

      <form method="get" className="flex flex-wrap items-center gap-2 panel p-3">
        <input name="q" defaultValue={q} placeholder="شماره، ایمیل یا نام گیرنده" className="input h-10 min-h-10 w-full sm:w-72" />
        <select name="status" defaultValue={status} className="select h-10 min-h-10 w-44 text-xs">
          <option value="">همهٔ وضعیت‌ها</option>
          {Object.entries(ORDER_STATUS_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <button type="submit" className="btn btn-sm">فیلتر</button>
        {q || status ? <Link href={adminPath("/orders")} className="text-xs text-muted underline underline-offset-4">پاک کردن</Link> : null}
      </form>

      <div className="admin-table-wrap panel">
        <table className="table min-w-[840px]">
          <thead><tr><th>شماره</th><th>مشتری</th><th>تاریخ</th><th>اقلام</th><th>مبلغ</th><th>وضعیت</th><th /></tr></thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td className="num text-xs">{order.number}</td>
                <td className="text-sm">{order.shippingName}<span className="mt-0.5 block text-[11px] text-muted" dir="ltr">{order.email}</span></td>
                <td className="text-[11px] text-muted">{formatDate(order.createdAt, true)}</td>
                <td className="num text-xs">{toPersianDigits(order._count.items)}</td>
                <td className="num text-xs">{formatToman(order.total)}</td>
                <td><span className={`badge ${ORDER_STATUS_TONE[order.status]}`}>{ORDER_STATUS_LABELS[order.status]}</span></td>
                <td><Link href={adminPath(`/orders/${order.id}`)} className="text-xs underline underline-offset-4 hover:text-accent">جزئیات</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 ? <p className="p-6 text-sm text-muted">سفارشی با این فیلترها پیدا نشد.</p> : null}
      </div>
    </div>
  );
}
