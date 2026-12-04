import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, formatToman } from "@/lib/text";
import { ORDER_STATUS_LABELS, ORDER_STATUS_TONE } from "@/lib/constants";
import { EmptyState } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "حساب من",
  robots: { index: false, follow: false },
};

export default async function AccountOverviewPage() {
  const user = await requireUser("/account");
  const [orders, orderCount, activeCount, wishlistCount, reviewCount, address] = await Promise.all([
    db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 4, include: { items: true } }),
    db.order.count({ where: { userId: user.id } }),
    db.order.count({ where: { userId: user.id, status: { in: ["PENDING", "AWAITING_PAYMENT", "PAID", "CONFIRMED", "PROCESSING", "SHIPPED"] } } }),
    db.wishlist.count({ where: { userId: user.id } }),
    db.review.count({ where: { userId: user.id } }),
    db.address.findFirst({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] }),
  ]);

  const stats = [
    { label: "سفارش‌ها", value: orderCount, href: "/account/orders" },
    { label: "در جریان", value: activeCount, href: "/account/orders" },
    { label: "علاقه‌مندی‌ها", value: wishlistCount, href: "/account/wishlist" },
    { label: "دیدگاه‌ها", value: reviewCount, href: "/account/reviews" },
  ];

  return (
    <div className="space-y-10">
      <section aria-labelledby="overview-title">
        <h2 id="overview-title" className="text-xl">یک نگاه</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((stat) => (
            <Link key={stat.label} href={stat.href} className="stat transition-colors hover:border-ink">
              <strong className="num">{stat.value}</strong>
              <span className="text-xs text-muted">{stat.label}</span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="orders-title">
        <div className="flex items-end justify-between gap-4 border-b border-ink pb-3">
          <h2 id="orders-title" className="text-xl">سفارش‌های اخیر</h2>
          <Link href="/account/orders" className="link-quiet text-xs">همهٔ سفارش‌ها</Link>
        </div>
        {orders.length === 0 ? (
          <EmptyState className="mt-6" title="هنوز سفارشی ندارید" description="اولین انتخاب‌هایتان را از فروشگاه بردارید." action={<Link href="/shop" className="btn btn-sm">دیدن محصولات</Link>} />
        ) : (
          <ul className="divide-y divide-rule">
            {orders.map((order) => (
              <li key={order.id}>
                <Link href={`/account/orders/${order.number}`} className="grid gap-2 py-4 sm:grid-cols-[1fr_auto_auto] sm:items-center sm:gap-6">
                  <div>
                    <p className="num text-sm">{order.number}</p>
                    <p className="mt-0.5 text-xs text-muted">{formatDate(order.createdAt)}، {order.items.length} قلم</p>
                  </div>
                  <span className={`badge ${ORDER_STATUS_TONE[order.status]}`}>{ORDER_STATUS_LABELS[order.status]}</span>
                  <span className="num text-sm">{formatToman(order.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="address-title" className="grid gap-6 sm:grid-cols-2">
        <div>
          <div className="flex items-end justify-between gap-4 border-b border-ink pb-3">
            <h2 id="address-title" className="text-xl">نشانی پیش‌فرض</h2>
            <Link href="/account/addresses" className="link-quiet text-xs">مدیریت</Link>
          </div>
          {address ? (
            <p className="mt-4 text-sm leading-7 text-ink-2">
              {address.fullName}<br />
              {address.province}، {address.city}<br />
              {address.line1}
              {address.line2 ? `، ${address.line2}` : ""}<br />
              <span className="num">{address.postalCode}</span>
            </p>
          ) : (
            <p className="mt-4 text-sm text-muted">هنوز نشانی ذخیره نکرده‌اید.</p>
          )}
        </div>
        <div>
          <div className="border-b border-ink pb-3"><h2 className="text-xl">پروفایل</h2></div>
          <p className="mt-4 text-sm leading-7 text-ink-2">
            {user.name}<br />
            <span dir="ltr">{user.email}</span>
            {user.phone ? <><br /><span dir="ltr">{user.phone}</span></> : null}
          </p>
          <Link href="/account/profile" className="link-quiet mt-4 inline-block text-xs">ویرایش پروفایل و رمز عبور</Link>
        </div>
      </section>
    </div>
  );
}
