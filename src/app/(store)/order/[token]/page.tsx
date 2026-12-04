import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock3 } from "lucide-react";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { formatDate, formatToman } from "@/lib/text";
import { ORDER_STATUS_LABELS, ORDER_STATUS_TONE, PAYMENT_STATUS_LABELS } from "@/lib/constants";
import { shippingLabel } from "@/lib/orders";
import { Breadcrumbs } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "سفارش ثبت‌شده",
  robots: { index: false, follow: false },
};

export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [order, user] = await Promise.all([
    db.order.findUnique({
      where: { publicToken: token },
      include: { items: true, payments: { orderBy: { createdAt: "desc" } }, events: { orderBy: { createdAt: "asc" } } },
    }),
    getSessionUser(),
  ]);
  if (!order) notFound();

  const paid = ["PAID", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "REFUNDED"].includes(order.status);
  const awaiting = order.status === "AWAITING_PAYMENT";

  return (
    <div className="container max-w-5xl py-10 sm:py-16">
      <Breadcrumbs items={[{ label: "سفارش", href: "/account/orders" }, { label: order.number }]} />
      <div className="mt-6 flex flex-wrap items-start justify-between gap-6">
        <div className="max-w-2xl">
          <span className={`badge ${ORDER_STATUS_TONE[order.status]}`}>{ORDER_STATUS_LABELS[order.status]}</span>
          <h1 className="mt-4 text-4xl">{paid ? "سفارش شما ثبت شد" : awaiting ? "سفارش در انتظار پرداخت است" : "وضعیت سفارش"}</h1>
          <p className="mt-3 text-sm leading-7 text-ink-2">
            شمارهٔ سفارش: <span className="num">{order.number}</span>
            <br />
            {formatDate(order.createdAt, true)}
          </p>
          {paid ? (
            <p className="mt-4 flex items-center gap-2 text-sm text-success"><CheckCircle2 className="h-4 w-4" strokeWidth={1.5} /> پرداخت شبیه‌سازی‌شده با موفقیت ثبت شد.</p>
          ) : awaiting ? (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link href={`/checkout/pay/${token}`} className="btn btn-primary">ادامهٔ پرداخت آزمایشی</Link>
              <span className="flex items-center gap-1.5 text-xs text-muted"><Clock3 className="h-3.5 w-3.5" /> سفارش تا پرداخت در انبار رزرو نمی‌شود.</span>
            </div>
          ) : null}
        </div>
        <div className="text-end">
          <p className="label">مبلغ سفارش</p>
          <p className="num mt-1 text-2xl font-medium">{formatToman(order.total)}</p>
        </div>
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-[1.3fr_0.7fr]">
        <div>
          <h2 className="text-xl">اقلام سفارش</h2>
          <ul className="mt-4 border-t border-ink">
            {order.items.map((item) => (
              <li key={item.id} className="grid grid-cols-[1fr_auto_auto] items-center gap-4 border-b border-rule py-4 text-sm">
                <span>
                  <span className="block">{item.productName}</span>
                  <span className="mt-0.5 block text-xs text-muted">{item.variantName}، {item.quantity} عدد</span>
                  {item.promotionName ? <span className="mt-0.5 block text-[10px] text-accent">{item.promotionName}</span> : null}
                </span>
                <span className="num text-xs text-muted">
                  {item.originalUnitPrice && item.originalUnitPrice > item.unitPrice ? <span className="block text-[10px] line-through">{formatToman(item.originalUnitPrice)}</span> : null}
                  {formatToman(item.unitPrice)}
                </span>
                <span className="num text-xs">{formatToman(item.lineTotal)}</span>
              </li>
            ))}
          </ul>

          <h2 className="mt-10 text-xl">پیگیری</h2>
          <ol className="mt-4 border-t border-ink">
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

        <aside className="space-y-6">
          <div className="border border-rule bg-card p-5 text-sm">
            <h2 className="text-base">نشانی تحویل</h2>
            <p className="mt-3 leading-7 text-ink-2">
              {order.shippingName}<br />
              {order.shippingProvince}، {order.shippingCity}<br />
              {order.shippingLine}<br />
              کد پستی: <span className="num">{order.shippingPostal}</span><br />
              <span dir="ltr">{order.shippingPhone}</span>
            </p>
          </div>

          <div className="border border-rule bg-card p-5 text-sm">
            <h2 className="text-base">پرداخت</h2>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-3"><dt className="text-muted">وضعیت</dt><dd>{order.payments[0] ? PAYMENT_STATUS_LABELS[order.payments[0].status] : "ثبت نشده"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">روش ارسال</dt><dd>{shippingLabel(order.shippingMethod)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">جمع کالاها</dt><dd className="num">{formatToman(order.subtotal + order.productDiscount)}</dd></div>
              {order.productDiscount > 0 ? <div className="flex justify-between gap-3 text-success"><dt>تخفیف محصولات</dt><dd className="num">− {formatToman(order.productDiscount)}</dd></div> : null}
              {order.discount > 0 ? <div className="flex justify-between gap-3 text-success"><dt>تخفیف سفارش</dt><dd className="num">− {formatToman(order.discount)}</dd></div> : null}
              <div className="flex justify-between gap-3"><dt className="text-muted">ارسال</dt><dd className="num">{order.shipping === 0 ? "رایگان" : formatToman(order.shipping)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">جمع</dt><dd className="num">{formatToman(order.total)}</dd></div>
            </dl>
            <p className="mt-3 text-[11px] leading-6 text-muted">این پرداخت شبیه‌سازی‌شده است و به معنای تراکنش مالی واقعی نیست.</p>
          </div>

          {user && order.userId === user.id ? (
            <Link href="/account/orders" className="btn btn-sm w-full">همهٔ سفارش‌های من</Link>
          ) : null}
          <Link href="/shop" className="btn w-full">ادامهٔ خرید</Link>
        </aside>
      </div>
    </div>
  );
}
