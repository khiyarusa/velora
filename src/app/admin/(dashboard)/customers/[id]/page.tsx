import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatDate, formatToman, toPersianDigits } from "@/lib/text";
import { ORDER_STATUS_LABELS, ORDER_STATUS_TONE } from "@/lib/constants";
import { Breadcrumbs } from "@/components/ui/primitives";
import { toggleCustomerAction } from "@/server/actions/admin";
import { adminPath } from "@/lib/admin-path";

export const dynamic = "force-dynamic";

export default async function AdminCustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const customer = await db.user.findFirst({
    where: { id, role: "CUSTOMER" },
    include: {
      addresses: { orderBy: { createdAt: "asc" } },
      orders: { orderBy: { createdAt: "desc" }, take: 20 },
      _count: { select: { orders: true, reviews: true, wishlist: true } },
    },
  });
  if (!customer) notFound();

  const paidTotal = customer.orders
    .filter((order) => ["PAID", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"].includes(order.status))
    .reduce((sum, order) => sum + order.total, 0);

  return (
    <div className="space-y-8">
      <Breadcrumbs items={[{ label: "مشتریان", href: adminPath("/customers") }, { label: customer.name }]} />
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-rule pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl">{customer.name}</h1>
            <span className={`badge ${customer.isActive ? "badge-success" : "badge-danger"}`}>{customer.isActive ? "فعال" : "غیرفعال"}</span>
          </div>
          <p className="mt-1 text-xs text-muted" dir="ltr">{customer.email}</p>
        </div>
        <form action={toggleCustomerAction}>
          <input type="hidden" name="id" value={customer.id} />
          <button type="submit" className="btn btn-sm">{customer.isActive ? "غیرفعال‌سازی حساب" : "فعال‌سازی حساب"}</button>
        </form>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="stat"><span className="text-xs text-muted">سفارش‌ها</span><strong className="num">{toPersianDigits(customer._count.orders)}</strong></div>
        <div className="stat"><span className="text-xs text-muted">مجموع پرداخت شبیه‌سازی‌شده</span><strong className="num text-[1.4rem]">{formatToman(paidTotal)}</strong></div>
        <div className="stat"><span className="text-xs text-muted">علاقه‌مندی‌ها</span><strong className="num">{toPersianDigits(customer._count.wishlist)}</strong></div>
        <div className="stat"><span className="text-xs text-muted">دیدگاه‌ها</span><strong className="num">{toPersianDigits(customer._count.reviews)}</strong></div>
      </div>

      <div className="grid gap-8 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="panel">
          <div className="border-b border-rule p-5"><h2 className="text-lg">سفارش‌های اخیر</h2></div>
          <div className="admin-table-wrap">
            <table className="table min-w-[560px]">
              <thead><tr><th>شماره</th><th>تاریخ</th><th>وضعیت</th><th>مبلغ</th><th /></tr></thead>
              <tbody>
                {customer.orders.map((order) => (
                  <tr key={order.id}>
                    <td className="num text-xs">{order.number}</td>
                    <td className="text-[11px] text-muted">{formatDate(order.createdAt)}</td>
                    <td><span className={`badge ${ORDER_STATUS_TONE[order.status]}`}>{ORDER_STATUS_LABELS[order.status]}</span></td>
                    <td className="num text-xs">{formatToman(order.total)}</td>
                    <td><Link href={adminPath(`/orders/${order.id}`)} className="text-xs underline underline-offset-4 hover:text-accent">جزئیات</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {customer.orders.length === 0 ? <p className="p-5 text-sm text-muted">این مشتری هنوز سفارشی ندارد.</p> : null}
          </div>
        </section>

        <section className="panel p-5 text-sm">
          <h2 className="text-lg">حساب</h2>
          <dl className="mt-4 space-y-2 text-xs">
            <div className="flex justify-between"><dt className="text-muted">تاریخ عضویت</dt><dd>{formatDate(customer.createdAt)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">موبایل</dt><dd dir="ltr">{customer.phone ?? "ثبت نشده"}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">نشانی‌ها</dt><dd className="num">{toPersianDigits(customer.addresses.length)}</dd></div>
          </dl>
          <h3 className="mt-6 border-t border-rule pt-4 text-sm">نشانی‌ها</h3>
          {customer.addresses.length === 0 ? <p className="mt-2 text-xs text-muted">نشانی ثبت نشده است.</p> : (
            <ul className="mt-2 space-y-3 text-xs leading-6 text-ink-2">
              {customer.addresses.map((address) => (
                <li key={address.id} className="border-b border-rule pb-2">
                  {address.province}، {address.city}، {address.line1}
                  {address.isDefault ? <span className="badge ms-2">پیش‌فرض</span> : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
