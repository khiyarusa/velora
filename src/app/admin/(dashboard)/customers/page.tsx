import Link from "next/link";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/text";
import { Alert } from "@/components/ui/primitives";
import { toggleCustomerAction } from "@/server/actions/admin";
import { adminPath } from "@/lib/admin-path";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; error?: string; saved?: string }>;
}) {
  const { q = "", error, saved } = await searchParams;
  const customers = await db.user.findMany({
    where: {
      role: "CUSTOMER",
      ...(q ? { OR: [{ name: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }] } : {}),
    },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { orders: true, reviews: true, wishlist: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">مشتریان</h1>
        <p className="mt-1 text-xs text-muted">حساب‌های مشتری؛ مدیران در این فهرست نمایش داده نمی‌شوند.</p>
      </div>
      {saved ? <Alert tone="success">وضعیت مشتری تغییر کرد.</Alert> : null}
      {error ? <Alert tone="danger">{error}</Alert> : null}

      <form method="get" className="flex flex-wrap items-center gap-2 panel p-3">
        <input name="q" defaultValue={q} placeholder="نام، ایمیل یا موبایل" className="input h-10 min-h-10 w-full sm:w-72" />
        <button type="submit" className="btn btn-sm">جست‌وجو</button>
        {q ? <Link href={adminPath("/customers")} className="text-xs text-muted underline underline-offset-4">پاک کردن</Link> : null}
      </form>

      <div className="admin-table-wrap panel">
        <table className="table min-w-[780px]">
          <thead><tr><th>مشتری</th><th>موبایل</th><th>سفارش‌ها</th><th>عضویت</th><th>وضعیت</th><th>عملیات</th></tr></thead>
          <tbody>
            {customers.map((customer) => (
              <tr key={customer.id}>
                <td className="text-sm">
                  <Link href={adminPath(`/customers/${customer.id}`)} className="hover:text-accent">{customer.name}</Link>
                  <span className="mt-0.5 block text-[11px] text-muted" dir="ltr">{customer.email}</span>
                </td>
                <td className="text-xs" dir="ltr">{customer.phone ?? "ثبت نشده"}</td>
                <td className="num text-xs">{customer._count.orders}</td>
                <td className="text-[11px] text-muted">{formatDate(customer.createdAt)}</td>
                <td><span className={`badge ${customer.isActive ? "badge-success" : "badge-danger"}`}>{customer.isActive ? "فعال" : "غیرفعال"}</span></td>
                <td>
                  <form action={toggleCustomerAction}>
                    <input type="hidden" name="id" value={customer.id} />
                    <button type="submit" className="text-xs text-muted underline underline-offset-4 hover:text-danger">{customer.isActive ? "غیرفعال‌سازی" : "فعال‌سازی"}</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {customers.length === 0 ? <p className="p-6 text-sm text-muted">مشتری با این جست‌وجو پیدا نشد.</p> : null}
      </div>
    </div>
  );
}
