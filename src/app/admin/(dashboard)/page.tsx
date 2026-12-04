import Link from "next/link";
import { ArrowLeft, CircleDollarSign, Package, ShoppingCart, Users } from "lucide-react";
import { db } from "@/lib/db";
import { formatDate, formatToman, toPersianDigits } from "@/lib/text";
import { ORDER_STATUS_LABELS, ORDER_STATUS_TONE } from "@/lib/constants";

export const dynamic = "force-dynamic";

const DAY = 86_400_000;

export default async function AdminDashboardPage() {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - 6);

  const [orderCount, revenue, customerCount, productCount, lowStock, recentOrders, pendingOrders, weekOrders] = await Promise.all([
    db.order.count(),
    db.order.aggregate({
      where: { status: { in: ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] } },
      _sum: { total: true },
    }),
    db.user.count({ where: { role: "CUSTOMER" } }),
    db.product.count({ where: { isActive: true } }),
    db.productVariant.findMany({
      where: { isActive: true, stock: { lte: 5 }, product: { isActive: true } },
      orderBy: { stock: "asc" },
      take: 6,
      include: { product: { select: { name: true, slug: true } } },
    }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
    db.order.count({ where: { status: { in: ["PENDING", "AWAITING_PAYMENT"] } } }),
    db.order.findMany({
      where: { createdAt: { gte: since }, status: { in: ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] } },
      select: { total: true, createdAt: true },
    }),
  ]);

  const days = Array.from({ length: 7 }).map((_, index) => {
    const date = new Date(since.getTime() + index * DAY);
    const key = date.toISOString().slice(0, 10);
    const total = weekOrders.filter((order) => order.createdAt.toISOString().slice(0, 10) === key).reduce((sum, order) => sum + order.total, 0);
    return { date, total };
  });
  const max = Math.max(...days.map((day) => day.total), 1);

  const stats = [
    { label: "سفارش‌ها", value: toPersianDigits(orderCount), note: `${toPersianDigits(pendingOrders)} در انتظار پرداخت`, icon: ShoppingCart },
    { label: "درآمد شبیه‌سازی‌شده", value: formatToman(revenue._sum.total ?? 0), note: "فقط سفارش‌های پرداخت‌شده", icon: CircleDollarSign },
    { label: "مشتریان", value: toPersianDigits(customerCount), note: "حساب‌های ثبت‌شده", icon: Users },
    { label: "محصولات فعال", value: toPersianDigits(productCount), note: `${toPersianDigits(lowStock.length)} تنوع کم‌موجود`, icon: Package },
  ];

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl">نمای کلی فروشگاه</h1>
          <p className="mt-1 text-sm text-muted">همهٔ اعداد از پایگاه دادهٔ نمایشی خوانده می‌شوند.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/products/new" className="btn btn-sm btn-primary">افزودن محصول</Link>
          <Link href="/admin/orders" className="btn btn-sm">سفارش‌ها</Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="stat">
            <span className="flex items-center justify-between gap-2 text-xs text-muted">
              {stat.label}
              <stat.icon className="h-4 w-4" strokeWidth={1.4} />
            </span>
            <strong className={stat.label === "درآمد شبیه‌سازی‌شده" ? "num text-[1.4rem]" : "num"}>{stat.value}</strong>
            <span className="text-[11px] text-muted">{stat.note}</span>
          </div>
        ))}
      </div>

      <div className="grid gap-8 xl:grid-cols-[1.1fr_0.9fr]">
        <section className="border border-rule bg-card p-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl">فروش هفت روز گذشته</h2>
            <span className="text-[11px] text-muted">پرداخت شبیه‌سازی‌شده</span>
          </div>
          <div className="mt-6 flex h-52 items-end justify-between gap-2 border-b border-rule pb-2" dir="ltr">
            {days.map((day) => (
              <div key={day.date.toISOString()} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <span className="num text-[10px] text-muted">{day.total > 0 ? toPersianDigits(Math.round(day.total / 1000)) + "ه" : ""}</span>
                <div className="w-full max-w-10" style={{ height: `${Math.max(2, (day.total / max) * 100)}%`, backgroundColor: "var(--color-accent)" }} />
                <span className="text-[10px] text-muted">
                  {new Intl.DateTimeFormat("fa-IR", { weekday: "short" }).format(day.date)}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="border border-rule bg-card">
          <div className="flex items-center justify-between gap-4 border-b border-rule p-5">
            <h2 className="text-xl">کم‌موجودها</h2>
            <Link href="/admin/products?stock=low" className="link-quiet text-xs">مدیریت</Link>
          </div>
          {lowStock.length === 0 ? (
            <p className="p-5 text-sm text-muted">تنوع کم‌موجودی ثبت نشده است.</p>
          ) : (
            <ul className="divide-y divide-rule">
              {lowStock.map((variant) => (
                <li key={variant.id} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
                  <Link href={`/admin/products/${variant.product.slug}`} className="min-w-0 truncate hover:text-accent">{variant.product.name}</Link>
                  <span className={variant.stock === 0 ? "badge badge-danger" : "badge badge-warning"}>
                    {variant.stock === 0 ? "ناموجود" : `${toPersianDigits(variant.stock)} عدد`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="border border-rule bg-card">
        <div className="flex items-center justify-between gap-4 border-b border-rule p-5">
          <h2 className="text-xl">سفارش‌های اخیر</h2>
          <Link href="/admin/orders" className="link-quiet flex items-center gap-1 text-xs">همه<ArrowLeft className="h-3.5 w-3.5" /></Link>
        </div>
        {recentOrders.length === 0 ? (
          <p className="p-5 text-sm text-muted">سفارشی ثبت نشده است.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="table min-w-[720px]">
              <thead><tr><th>شماره</th><th>تاریخ</th><th>وضعیت</th><th>مبلغ</th><th /></tr></thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="num">{order.number}</td>
                    <td className="text-xs text-muted">{formatDate(order.createdAt, true)}</td>
                    <td><span className={`badge ${ORDER_STATUS_TONE[order.status]}`}>{ORDER_STATUS_LABELS[order.status]}</span></td>
                    <td className="num text-xs">{formatToman(order.total)}</td>
                    <td><Link href={`/admin/orders/${order.id}`} className="text-xs underline underline-offset-4 hover:text-accent">جزئیات</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
