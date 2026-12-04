import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { formatToman } from "@/lib/text";
import { ORDER_STATUS_LABELS, ORDER_STATUS_TONE } from "@/lib/constants";
import { SimulatedPaymentForm } from "@/components/store/payment-form";
import { Breadcrumbs } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "پرداخت سفارش",
  robots: { index: false, follow: false },
};

export default async function PayOrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const order = await db.order.findUnique({ where: { publicToken: token }, include: { items: true, payments: true } });
  if (!order) notFound();
  if (!["AWAITING_PAYMENT", "PENDING"].includes(order.status)) redirect(`/order/${token}`);

  return (
    <div className="container max-w-5xl py-10 sm:py-16">
      <Breadcrumbs items={[{ label: "تسویه حساب", href: "/checkout" }, { label: "پرداخت" }]} />
      <div className="mt-6 max-w-2xl">
        <span className={`badge ${ORDER_STATUS_TONE[order.status]}`}>{ORDER_STATUS_LABELS[order.status]}</span>
        <h1 className="mt-4 text-4xl">پرداخت آزمایشی سفارش</h1>
        <p className="mt-3 text-sm leading-7 text-ink-2">
          سفارش <span className="num">{order.number}</span> ثبت شد. برای تکمیل نمایشی، پرداخت را تأیید کنید. این مرحله هیچ تراکنش مالی واقعی انجام نمی‌دهد.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1fr]">
        <SimulatedPaymentForm token={token} amountLabel={formatToman(order.total)} />

        <aside className="border border-rule bg-card p-5">
          <h2 className="text-xl">خلاصهٔ سفارش</h2>
          <ul className="mt-4 divide-y divide-rule border-y border-rule">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-4 py-3 text-sm">
                <span>
                  <span className="block">{item.productName}</span>
                  <span className="mt-0.5 block text-xs text-muted">{item.variantName}، {item.quantity} عدد</span>
                </span>
                <span className="num shrink-0 text-xs">{formatToman(item.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex items-center justify-between"><dt className="text-ink-2">جمع کالاها</dt><dd className="num">{formatToman(order.subtotal + order.productDiscount)}</dd></div>
            {order.productDiscount > 0 ? <div className="flex items-center justify-between text-success"><dt>تخفیف محصولات</dt><dd className="num">− {formatToman(order.productDiscount)}</dd></div> : null}
            {order.discount > 0 ? <div className="flex items-center justify-between text-success"><dt>تخفیف سفارش</dt><dd className="num">− {formatToman(order.discount)}</dd></div> : null}
            <div className="flex items-center justify-between"><dt className="text-ink-2">ارسال</dt><dd className="num">{order.shipping === 0 ? "رایگان" : formatToman(order.shipping)}</dd></div>
            <div className="flex items-center justify-between border-t border-ink pt-3 text-base"><dt>مبلغ نهایی</dt><dd className="num font-medium">{formatToman(order.total)}</dd></div>
          </dl>
          <Link href="/cart" className="link-quiet mt-5 inline-block text-xs">بازگشت به سبد</Link>
        </aside>
      </div>
    </div>
  );
}
