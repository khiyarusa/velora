import Link from "next/link";
import { ArrowLeft, CircleDollarSign, Clock3, Package, ShoppingCart, Tags, TriangleAlert, Users } from "lucide-react";
import { db } from "@/lib/db";
import { formatDate, formatToman, toPersianDigits } from "@/lib/text";
import { ORDER_STATUS_LABELS, ORDER_STATUS_TONE } from "@/lib/constants";

export const dynamic = "force-dynamic";

const DAY = 86_400_000;
const PAID_STATUSES = ["PAID", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] as const;

export default async function AdminDashboardPage() {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - 6);

  const [orderCount, revenue, customerCount, productCount, pendingCount, activePromotions, outCount, lowStockCandidates, recentOrders, weekOrders, risks, recentActivity] = await Promise.all([
    db.order.count(),
    db.order.aggregate({ where: { status: { in: [...PAID_STATUSES] } }, _sum: { total: true } }),
    db.user.count({ where: { role: "CUSTOMER" } }),
    db.product.count({ where: { status: "ACTIVE" } }),
    db.order.count({ where: { status: { in: ["PENDING", "AWAITING_PAYMENT"] } } }),
    db.coupon.count({ where: { isActive: true, OR: [{ endsAt: null }, { endsAt: { gte: new Date() } }] } }),
    db.productVariant.count({ where: { isActive: true, stock: { lte: 0 }, product: { status: "ACTIVE" } } }),
    db.productVariant.findMany({
      where: { isActive: true, stock: { gt: 0 }, product: { status: "ACTIVE" } },
      orderBy: { stock: "asc" },
      take: 20,
      include: { product: { select: { id: true, name: true, slug: true, lowStockThreshold: true } } },
    }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
    db.order.findMany({
      where: { createdAt: { gte: since }, status: { in: [...PAID_STATUSES] } },
      select: { total: true, createdAt: true },
    }),
    db.product.findMany({
      where: { status: "ACTIVE", variants: { some: { isActive: true, stock: { lte: 0 } } } },
      take: 4,
      select: { id: true, name: true, slug: true },
    }),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 6, include: { actor: { select: { name: true } } } }),
  ]);

  const lowStock = lowStockCandidates.filter((variant) => variant.stock <= (variant.product.lowStockThreshold ?? 5)).slice(0, 6);
  const days = Array.from({ length: 7 }).map((_, index) => {
    const date = new Date(since.getTime() + index * DAY);
    const key = date.toISOString().slice(0, 10);
    const total = weekOrders.filter((order) => order.createdAt.toISOString().slice(0, 10) === key).reduce((sum, order) => sum + order.total, 0);
    return { date, total };
  });
  const max = Math.max(...days.map((day) => day.total), 1);

  const stats = [
    { label: "کل سفارش‌ها", value: toPersianDigits(orderCount), note: `${toPersianDigits(pendingCount)} در انتظار اقدام`, icon: ShoppingCart, href: "/admin/orders" },
    { label: "درآمد شبیه‌سازی‌شده", value: formatToman(revenue._sum.total ?? 0), note: "از سفارش‌های ثبت‌شده", icon: CircleDollarSign, href: "/admin/orders" },
    { label: "محصولات فعال", value: toPersianDigits(productCount), note: `${toPersianDigits(outCount)} تنوع ناموجود`, icon: Package, href: "/admin/products" },
    { label: "کمپین‌های فعال", value: toPersianDigits(activePromotions), note: "کمپین خودکار و کددار", icon: Tags, href: "/admin/promotions" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl">نمای کلی فروشگاه</h1>
          <p className="mt-1 text-sm text-muted">تصویر عملیاتی فروشگاه از پایگاه داده؛ داده‌های نمایشی با همان برچسب مشخص شده‌اند.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/promotions" className="btn btn-sm">ساخت کمپین</Link>
          <Link href="/admin/inventory" className="btn btn-sm">موجودی</Link>
          <Link href="/admin/products/new" className="btn btn-sm btn-primary">افزودن محصول</Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href} className="stat transition-colors hover:border-ink">
            <span className="flex items-center justify-between gap-2 text-xs text-muted">
              {stat.label}
              <stat.icon className="h-4 w-4" strokeWidth={1.4} />
            </span>
            <strong className={stat.label === "درآمد شبیه‌سازی‌شده" ? "num text-[1.35rem]" : "num"}>{stat.value}</strong>
            <span className="text-[11px] text-muted">{stat.note}</span>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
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
                <span className="text-[10px] text-muted">{new Intl.DateTimeFormat("fa-IR", { weekday: "short" }).format(day.date)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="border border-rule bg-card">
          <div className="flex items-center justify-between gap-4 border-b border-rule p-5">
            <h2 className="text-xl">نیازمند توجه</h2>
            <Link href="/admin/inventory?stock=low" className="link-quiet text-xs">انبار</Link>
          </div>
          <div className="grid gap-3 p-5 sm:grid-cols-2">
            <div className="border border-rule p-3">
              <p className="flex items-center gap-2 text-xs text-muted"><TriangleAlert className="h-4 w-4 text-accent" /> کم‌موجود</p>
              <p className="num mt-2 text-2xl">{toPersianDigits(lowStock.length)}</p>
            </div>
            <div className="border border-rule p-3">
              <p className="flex items-center gap-2 text-xs text-muted"><Package className="h-4 w-4 text-danger" /> ناموجود</p>
              <p className="num mt-2 text-2xl">{toPersianDigits(outCount)}</p>
            </div>
            <div className="border border-rule p-3">
              <p className="flex items-center gap-2 text-xs text-muted"><Clock3 className="h-4 w-4" /> در انتظار</p>
              <p className="num mt-2 text-2xl">{toPersianDigits(pendingCount)}</p>
            </div>
            <div className="border border-rule p-3">
              <p className="flex items-center gap-2 text-xs text-muted"><Users className="h-4 w-4" /> مشتریان</p>
              <p className="num mt-2 text-2xl">{toPersianDigits(customerCount)}</p>
            </div>
          </div>
          {risks.length > 0 ? (
            <div className="border-t border-rule px-5 py-3">
              {risks.map((product) => <Link key={product.id} href={`/admin/products/${product.id}`} className="block border-b border-rule py-2 text-xs text-danger last:border-0 hover:text-accent">{product.name}، ناموجود</Link>)}
            </div>
          ) : null}
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="border border-rule bg-card">
          <div className="flex items-center justify-between gap-4 border-b border-rule p-5">
            <h2 className="text-xl">سفارش‌های اخیر</h2>
            <Link href="/admin/orders" className="link-quiet flex items-center gap-1 text-xs">همه<ArrowLeft className="h-3.5 w-3.5" /></Link>
          </div>
          <div className="admin-table-wrap">
            <table className="table min-w-[620px]">
              <thead><tr><th>شماره</th><th>تاریخ</th><th>وضعیت</th><th>مبلغ</th><th /></tr></thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="num text-xs">{order.number}</td>
                    <td className="text-[11px] text-muted">{formatDate(order.createdAt, true)}</td>
                    <td><span className={`badge ${ORDER_STATUS_TONE[order.status]}`}>{ORDER_STATUS_LABELS[order.status]}</span></td>
                    <td className="num text-xs">{formatToman(order.total)}</td>
                    <td><Link href={`/admin/orders/${order.id}`} className="text-xs underline underline-offset-4 hover:text-accent">جزئیات</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {recentOrders.length === 0 ? <p className="p-5 text-sm text-muted">سفارشی ثبت نشده است.</p> : null}
          </div>
        </section>

        <section className="self-start border border-rule bg-card">
          <div className="flex items-center justify-between gap-4 border-b border-rule p-5">
            <h2 className="text-xl">فعالیت اخیر</h2>
            <Link href="/admin/audit" className="link-quiet text-xs">گزارش کامل</Link>
          </div>
          <ul className="divide-y divide-rule">
            {recentActivity.map((log) => (
              <li key={log.id} className="flex items-start justify-between gap-3 px-5 py-3 text-xs">
                <span><span className="block" dir="ltr">{log.action}</span><span className="mt-0.5 block text-[10px] text-muted">{log.actor?.name ?? "سیستم"} · {log.entity}</span></span>
                <time className="shrink-0 text-[10px] text-muted">{formatDate(log.createdAt, true)}</time>
              </li>
            ))}
          </ul>
          {recentActivity.length === 0 ? <p className="p-5 text-sm text-muted">فعالیتی ثبت نشده است.</p> : null}
        </section>
      </div>

      <section className="border border-rule bg-card">
        <div className="flex items-center justify-between gap-4 border-b border-rule p-5">
          <h2 className="text-xl">کم‌موجودها</h2>
          <Link href="/admin/inventory" className="text-xs text-muted underline underline-offset-4">مدیریت موجودی</Link>
        </div>
        {lowStock.length === 0 ? <p className="p-5 text-sm text-muted">تنوع کم‌موجودی ثبت نشده است.</p> : (
          <div className="admin-table-wrap">
            <table className="table min-w-[640px]">
              <thead><tr><th>محصول</th><th>تنوع</th><th>موجودی</th><th>آستانه</th><th /></tr></thead>
              <tbody>
                {lowStock.map((variant) => (
                  <tr key={variant.id}>
                    <td className="text-sm">{variant.product.name}</td>
                    <td className="text-xs text-muted">{variant.name}</td>
                    <td className="num text-xs text-accent">{toPersianDigits(variant.stock)}</td>
                    <td className="num text-xs">{toPersianDigits(variant.product.lowStockThreshold ?? 5)}</td>
                    <td><Link href={`/admin/products/${variant.product.id}`} className="text-xs underline underline-offset-4 hover:text-accent">مدیریت</Link></td>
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
