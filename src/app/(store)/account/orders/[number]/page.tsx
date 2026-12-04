import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, formatToman } from "@/lib/text";
import { ORDER_STATUS_LABELS, ORDER_STATUS_TONE, PAYMENT_STATUS_LABELS } from "@/lib/constants";
import { shippingLabel } from "@/lib/orders";
import { Breadcrumbs } from "@/components/ui/primitives";
import { CancelOrderButton } from "@/components/account/cancel-order-button";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "جزئیات سفارش",
  robots: { index: false, follow: false },
};

export default async function AccountOrderPage({ params }: { params: Promise<{ number: string }> }) {
  const user = await requireUser("/account/orders");
  const { number } = await params;
  const order = await db.order.findFirst({
    where: { number, userId: user.id },
    include: { items: true, payments: { orderBy: { createdAt: "desc" } }, events: { orderBy: { createdAt: "asc" } } },
  });
  if (!order) notFound();

  return (
    <div>
      <Breadcrumbs items={[{ label: "سفارش‌ها", href: "/account/orders" }, { label: order.number }]} />
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4 border-b border-ink pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="num text-2xl">{order.number}</h2>
            <span className={`badge ${ORDER_STATUS_TONE[order.status]}`}>{ORDER_STATUS_LABELS[order.status]}</span>
          </div>
          <p className="mt-1 text-xs text-muted">{formatDate(order.createdAt, true)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {order.status === "AWAITING_PAYMENT" ? <Link href={`/checkout/pay/${order.publicToken}`} className="btn btn-sm btn-primary">ادامهٔ پرداخت</Link> : null}
          {["PENDING", "AWAITING_PAYMENT"].includes(order.status) ? <CancelOrderButton orderId={order.id} /> : null}
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.3fr_0.7fr]">
        <div>
          <h3 className="text-lg">اقلام</h3>
          <ul className="mt-3 border-t border-rule">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-4 border-b border-rule py-3 text-sm">
                <span>
                  <span className="block">{item.productName}</span>
                  <span className="mt-0.5 block text-xs text-muted">{item.variantName}، {item.quantity} عدد</span>
                  {item.promotionName ? <span className="mt-0.5 block text-[10px] text-accent">{item.promotionName}</span> : null}
                </span>
                <span className="num shrink-0 text-end text-xs">
                  {item.originalUnitPrice && item.originalUnitPrice > item.unitPrice ? <span className="block text-[10px] text-muted line-through">{formatToman(item.originalUnitPrice)}</span> : null}
                  {formatToman(item.lineTotal)}
                </span>
              </li>
            ))}
          </ul>

          <h3 className="mt-8 text-lg">پیگیری</h3>
          <ol className="mt-3 border-t border-rule">
            {order.events.map((event) => (
              <li key={event.id} className="flex items-start justify-between gap-4 border-b border-rule py-3 text-sm">
                <span>
                  <span>{ORDER_STATUS_LABELS[event.status]}</span>
                  {event.note ? <span className="mt-0.5 block text-xs text-muted">{event.note}</span> : null}
                </span>
                <time dateTime={event.createdAt.toISOString()} className="shrink-0 text-xs text-muted">{formatDate(event.createdAt, true)}</time>
              </li>
            ))}
          </ol>
        </div>

        <aside className="space-y-5">
          <div className="border border-rule bg-card p-5 text-sm">
            <h3 className="text-base">خلاصهٔ پرداخت</h3>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between"><dt className="text-muted">جمع کالاها</dt><dd className="num">{formatToman(order.subtotal + order.productDiscount)}</dd></div>
              {order.productDiscount > 0 ? <div className="flex justify-between text-success"><dt>تخفیف محصولات</dt><dd className="num">− {formatToman(order.productDiscount)}</dd></div> : null}
              {order.discount > 0 ? <div className="flex justify-between text-success"><dt>تخفیف سفارش</dt><dd className="num">− {formatToman(order.discount)}</dd></div> : null}
              <div className="flex justify-between"><dt className="text-muted">ارسال</dt><dd className="num">{order.shipping === 0 ? "رایگان" : formatToman(order.shipping)}</dd></div>
              <div className="flex justify-between border-t border-ink pt-2 text-sm"><dt>جمع</dt><dd className="num">{formatToman(order.total)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">پرداخت</dt><dd>{order.payments[0] ? PAYMENT_STATUS_LABELS[order.payments[0].status] : "ثبت نشده"}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">روش ارسال</dt><dd>{shippingLabel(order.shippingMethod)}</dd></div>
            </dl>
          </div>

          <div className="border border-rule bg-card p-5 text-sm">
            <h3 className="text-base">نشانی</h3>
            <p className="mt-3 text-xs leading-6 text-ink-2">
              {order.shippingName}<br />
              {order.shippingProvince}، {order.shippingCity}<br />
              {order.shippingLine}<br />
              <span className="num">{order.shippingPostal}</span>
            </p>
          </div>

          <Link href={`/order/${order.publicToken}`} className="btn btn-sm w-full">نمای عمومی سفارش</Link>
        </aside>
      </div>
    </div>
  );
}
