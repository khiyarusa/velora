import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, formatToman } from "@/lib/text";
import { ORDER_STATUS_LABELS, ORDER_STATUS_TONE } from "@/lib/constants";
import { EmptyState } from "@/components/ui/primitives";
import { CancelOrderButton } from "@/components/account/cancel-order-button";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "سفارش‌های من",
  robots: { index: false, follow: false },
};

export default async function AccountOrdersPage() {
  const user = await requireUser("/account/orders");
  const orders = await db.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { items: { take: 1 }, payments: { take: 1 } },
  });

  return (
    <div>
      <div className="flex items-end justify-between gap-4 border-b border-ink pb-3">
        <h2 className="text-2xl">سفارش‌ها</h2>
        <span className="num text-xs text-muted">{orders.length} سفارش</span>
      </div>

      {orders.length === 0 ? (
        <EmptyState className="mt-6" title="هنوز سفارشی ندارید" description="با اولین خرید، سفارش‌ها اینجا نمایش داده می‌شوند." action={<Link href="/shop" className="btn btn-sm">دیدن محصولات</Link>} />
      ) : (
        <ul className="divide-y divide-rule">
          {orders.map((order) => (
            <li key={order.id} className="py-6">
              <div className="grid gap-4 sm:grid-cols-[84px_1fr_auto] sm:items-start">
                <Link href={`/account/orders/${order.number}`} className="relative aspect-[4/5] w-20 overflow-hidden bg-paper-2">
                  {order.items[0]?.imageUrl ? (
                    <Image src={order.items[0].imageUrl} alt={order.items[0].productName} width={200} height={250} sizes="80px" className="h-full w-full object-cover" />
                  ) : null}
                </Link>
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Link href={`/account/orders/${order.number}`} className="num text-sm hover:text-accent">{order.number}</Link>
                    <span className={`badge ${ORDER_STATUS_TONE[order.status]}`}>{ORDER_STATUS_LABELS[order.status]}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted">{formatDate(order.createdAt, true)}</p>
                  <p className="mt-1 text-xs text-ink-2">{order.items[0]?.productName}{order.items.length > 1 ? ` و ${order.items.length - 1} قلم دیگر` : ""}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <Link href={`/account/orders/${order.number}`} className="link-quiet text-xs">جزئیات سفارش</Link>
                    {["PENDING", "AWAITING_PAYMENT"].includes(order.status) ? <CancelOrderButton orderId={order.id} compact /> : null}
                    {order.status === "AWAITING_PAYMENT" ? <Link href={`/checkout/pay/${order.publicToken}`} className="link-quiet text-xs">ادامهٔ پرداخت</Link> : null}
                  </div>
                </div>
                <p className="num text-sm sm:text-end">{formatToman(order.total)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
