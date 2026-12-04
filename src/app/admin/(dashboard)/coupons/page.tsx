import Link from "next/link";
import { db } from "@/lib/db";
import { formatDate, formatToman, toPersianDigits } from "@/lib/text";
import { Alert } from "@/components/ui/primitives";
import { saveCouponAction, toggleCouponAction } from "@/server/actions/admin";

export const dynamic = "force-dynamic";

function dateInput(date: Date | null): string {
  if (!date) return "";
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export default async function AdminCouponsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; error?: string; saved?: string }>;
}) {
  const { edit, error, saved } = await searchParams;
  const coupons = await db.coupon.findMany({ orderBy: { createdAt: "desc" } });
  const editing = edit ? coupons.find((coupon) => coupon.id === edit) : undefined;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">کدهای تخفیف</h1>
        <p className="mt-1 text-xs text-muted">درصدی یا مبلغ ثابت، با سقف استفاده و حداقل خرید.</p>
      </div>
      {saved ? <Alert tone="success">ذخیره شد.</Alert> : null}
      {error ? <Alert tone="danger">{error}</Alert> : null}

      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <section className="border border-rule bg-card p-5">
          <h2 className="text-lg">{editing ? "ویرایش کد" : "کد جدید"}</h2>
          <form action={saveCouponAction} className="mt-5 grid gap-4">
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
            <div className="field"><label htmlFor="coupon-code">کد</label><input id="coupon-code" name="code" required defaultValue={editing?.code ?? ""} className="input uppercase" dir="ltr" maxLength={40} /></div>
            <div className="field"><label htmlFor="coupon-desc">توضیح</label><input id="coupon-desc" name="description" defaultValue={editing?.description ?? ""} className="input" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="field">
                <label htmlFor="coupon-type">نوع</label>
                <select id="coupon-type" name="type" defaultValue={editing?.type ?? "PERCENT"} className="select">
                  <option value="PERCENT">درصدی</option>
                  <option value="FIXED">مبلغ ثابت</option>
                </select>
              </div>
              <div className="field"><label htmlFor="coupon-value">مقدار (٪ یا تومان)</label><input id="coupon-value" name="value" type="number" min={1} required defaultValue={editing?.value ?? 10} className="input" dir="ltr" /></div>
              <div className="field"><label htmlFor="coupon-min">حداقل خرید</label><input id="coupon-min" name="minSubtotal" type="number" min={0} defaultValue={editing?.minSubtotal ?? 0} className="input" dir="ltr" /></div>
              <div className="field"><label htmlFor="coupon-maxuses">حداکثر استفاده</label><input id="coupon-maxuses" name="maxUses" type="number" min={1} defaultValue={editing?.maxUses ?? ""} className="input" dir="ltr" placeholder="بی‌نهایت" /></div>
              <div className="field"><label htmlFor="coupon-peruser">سقف هر کاربر</label><input id="coupon-peruser" name="perUserLimit" type="number" min={1} defaultValue={editing?.perUserLimit ?? ""} className="input" dir="ltr" placeholder="بی‌نهایت" /></div>
              <div className="field"><label htmlFor="coupon-start">شروع</label><input id="coupon-start" name="startsAt" type="datetime-local" defaultValue={dateInput(editing?.startsAt ?? null)} className="input" dir="ltr" /></div>
              <div className="field"><label htmlFor="coupon-end">پایان</label><input id="coupon-end" name="endsAt" type="datetime-local" defaultValue={dateInput(editing?.endsAt ?? null)} className="input" dir="ltr" /></div>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={editing?.isActive ?? true} className="checkbox" /> فعال</label>
            <div className="flex gap-2">
              <button type="submit" className="btn btn-primary">ذخیره</button>
              {editing ? <Link href="/admin/coupons" className="btn">انصراف</Link> : null}
            </div>
          </form>
        </section>

        <div className="admin-table-wrap border border-rule bg-card">
          <table className="table min-w-[680px]">
            <thead><tr><th>کد</th><th>تخفیف</th><th>حداقل خرید</th><th>استفاده</th><th>پایان</th><th>وضعیت</th><th /></tr></thead>
            <tbody>
              {coupons.map((coupon) => (
                <tr key={coupon.id}>
                  <td className="text-sm" dir="ltr">{coupon.code}</td>
                  <td className="num text-xs">{coupon.type === "PERCENT" ? `${toPersianDigits(coupon.value)}٪` : formatToman(coupon.value)}</td>
                  <td className="num text-xs">{formatToman(coupon.minSubtotal)}</td>
                  <td className="num text-xs">{toPersianDigits(coupon.usedCount)}{coupon.maxUses ? ` / ${toPersianDigits(coupon.maxUses)}` : ""}</td>
                  <td className="text-[11px] text-muted">{coupon.endsAt ? formatDate(coupon.endsAt) : "ثبت نشده"}</td>
                  <td><span className={`badge ${coupon.isActive ? "badge-success" : "badge"}`}>{coupon.isActive ? "فعال" : "غیرفعال"}</span></td>
                  <td>
                    <div className="flex items-center gap-3">
                      <Link href={`/admin/coupons?edit=${coupon.id}`} className="text-xs underline underline-offset-4 hover:text-accent">ویرایش</Link>
                      <form action={toggleCouponAction}>
                        <input type="hidden" name="id" value={coupon.id} />
                        <button type="submit" className="text-xs text-muted underline underline-offset-4 hover:text-danger">{coupon.isActive ? "غیرفعال" : "فعال"}</button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
