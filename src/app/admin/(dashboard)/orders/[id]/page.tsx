import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatDate, formatToman } from "@/lib/text";
import { ORDER_STATUS_LABELS, ORDER_STATUS_TONE, PAYMENT_STATUS_LABELS } from "@/lib/constants";
import { nextStatuses, shippingLabel, type OrderStatusValue } from "@/lib/orders";
import { Breadcrumbs } from "@/components/ui/primitives";
import { OrderStatusForm } from "@/components/admin/order-status-form";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await db.order.findUnique({
    where: { id },
    include: {
      items: true,
      payments: { orderBy: { createdAt: "desc" } },
      events: { orderBy: { createdAt: "asc" } },
      user: { select: { id: true, name: true, email: true } },
      coupon: { select: { code: true } },
    },
  });
  if (!order) notFound();

  return (
    <div className="space-y-8">
      <Breadcrumbs items={[{ label: "سفارش‌ها", href: "/admin/orders" }, { label: order.number }]} />
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-rule pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="num text-3xl">{order.number}</h1>
            <span className={`badge ${ORDER_STATUS_TONE[order.status]}`}>{ORDER_STATUS_LABELS[order.status]}</span>
          </div>
          <p className="mt-1 text-xs text-muted">{formatDate(order.createdAt, true)}</p>
        </div>
        <Link href={`/order/${order.publicToken}`} className="btn btn-sm">نمای مشتری</Link>
      </div>

      <div className="grid gap-8 xl:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-8">
          <section className="border border-rule bg-card">
            <div className="border-b border-rule p-5"><h2 className="text-lg">اقلام سفارش</h2></div>
            <div className="admin-table-wrap">
              <table className="table min-w-[620px]">
                <thead><tr><th>محصول</th><th>SKU</th><th>قیمت واحد</th><th>تعداد</th><th>جمع</th></tr></thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td className="text-sm">{item.productName}<span className="mt-0.5 block text-[11px] text-muted">{item.variantName}</span>{item.promotionName ? <span className="mt-0.5 block text-[10px] text-accent">{item.promotionName}</span> : null}</td>
                      <td className="text-[11px]" dir="ltr">{item.sku}</td>
                      <td className="num text-xs">{item.originalUnitPrice && item.originalUnitPrice > item.unitPrice ? <span className="block text-[10px] text-muted line-through">{formatToman(item.originalUnitPrice)}</span> : null}{formatToman(item.unitPrice)}</td>
                      <td className="num text-xs">{item.quantity}</td>
                      <td className="num text-xs">{formatToman(item.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="border-t border-rule p-5 text-sm">
              <div className="flex justify-between py-1"><dt className="text-muted">جمع کالاها</dt><dd className="num">{formatToman(order.subtotal + order.productDiscount)}</dd></div>
              {order.productDiscount > 0 ? <div className="flex justify-between py-1 text-success"><dt>تخفیف محصولات</dt><dd className="num">− {formatToman(order.productDiscount)}</dd></div> : null}
              {order.discount > 0 ? <div className="flex justify-between py-1 text-success"><dt>تخفیف سفارش {order.coupon?.code ? `(${order.coupon.code})` : ""}</dt><dd className="num">− {formatToman(order.discount)}</dd></div> : null}
              <div className="flex justify-between py-1"><dt className="text-muted">ارسال</dt><dd className="num">{order.shipping === 0 ? "رایگان" : formatToman(order.shipping)}</dd></div>
              <div className="mt-2 flex justify-between border-t border-ink pt-2 text-base"><dt>جمع</dt><dd className="num">{formatToman(order.total)}</dd></div>
            </dl>
          </section>

          <section className="border border-rule bg-card p-5">
            <h2 className="text-lg">تاریخچهٔ وضعیت</h2>
            <ol className="mt-4 border-t border-rule">
              {order.events.map((event) => (
                <li key={event.id} className="flex items-start justify-between gap-4 border-b border-rule py-3 text-sm">
                  <div>
                    <span>{ORDER_STATUS_LABELS[event.status]}</span>
                    {event.note ? <span className="mt-0.5 block text-xs text-muted">{event.note}</span> : null}
                  </div>
                  <time className="text-xs text-muted">{formatDate(event.createdAt, true)}</time>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="border border-rule bg-card p-5">
            <h2 className="text-lg">مدیریت وضعیت</h2>
            <div className="mt-4">
              <OrderStatusForm orderId={order.id} current={order.status} options={nextStatuses(order.status as OrderStatusValue)} />
            </div>
          </section>

          <section className="border border-rule bg-card p-5 text-sm">
            <h2 className="text-lg">مشتری</h2>
            <p className="mt-3">{order.shippingName}</p>
            <p className="mt-1 text-xs text-muted" dir="ltr">{order.email}</p>
            <p className="mt-1 text-xs text-muted" dir="ltr">{order.shippingPhone}</p>
            {order.user ? <Link href={`/admin/customers/${order.user.id}`} className="link-quiet mt-2 inline-block text-xs">حساب مشتری</Link> : <p className="mt-2 text-xs text-muted">خرید مهمان</p>}
          </section>

          <section className="border border-rule bg-card p-5 text-sm">
            <h2 className="text-lg">ارسال</h2>
            <p className="mt-3 leading-7 text-ink-2">
              {order.shippingProvince}، {order.shippingCity}<br />
              {order.shippingLine}<br />
              کد پستی: <span className="num">{order.shippingPostal}</span><br />
              روش: {shippingLabel(order.shippingMethod)}
            </p>
            {order.note ? <p className="mt-2 border-t border-rule pt-2 text-xs text-muted">یادداشت: {order.note}</p> : null}
          </section>

          <section className="border border-rule bg-card p-5 text-sm">
            <h2 className="text-lg">پرداخت</h2>
            {order.payments.map((payment) => (
              <div key={payment.id} className="mt-3 text-xs">
                <p>{PAYMENT_STATUS_LABELS[payment.status]}</p>
                <p className="mt-1 text-muted" dir="ltr">{payment.reference}</p>
                <p className="mt-1 text-muted">شبیه‌سازی‌شده: {payment.simulated ? "بله" : "خیر"}</p>
              </div>
            ))}
          </section>
        </aside>
      </div>
    </div>
  );
}
