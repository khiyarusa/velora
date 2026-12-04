import Link from "next/link";
import { db } from "@/lib/db";
import { Alert } from "@/components/ui/primitives";
import { toPersianDigits } from "@/lib/text";
import { deleteLabelAction, saveLabelAction } from "@/server/actions/admin";
import { ConfirmAction } from "@/components/admin/confirm-action";
import { adminPath } from "@/lib/admin-path";

export const dynamic = "force-dynamic";

export default async function AdminLabelsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; saved?: string; error?: string }>;
}) {
  const { edit, saved, error } = await searchParams;
  const labels = await db.productLabel.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { assignments: true } } },
  });
  const editing = edit ? labels.find((label) => label.id === edit) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">برچسب‌های محصول</h1>
        <p className="mt-1 text-xs text-muted">برچسب بازاریابی فقط نمایش است و روی قیمت اثر نمی‌گذارد. تخفیف‌ها فقط از کمپین‌ها می‌آیند.</p>
      </div>
      {saved ? <Alert tone="success">برچسب ذخیره شد.</Alert> : null}
      {error ? <Alert tone="danger">{error}</Alert> : null}

      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <section className="panel p-5">
          <h2 className="text-lg">{editing ? "ویرایش برچسب" : "برچسب جدید"}</h2>
          <form action={saveLabelAction} className="mt-5 grid gap-4">
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
            <div className="field"><label htmlFor="label-name">نام</label><input id="label-name" name="name" required defaultValue={editing?.name ?? ""} className="input" /></div>
            <div className="field"><label htmlFor="label-slug">نامک</label><input id="label-slug" name="slug" defaultValue={editing?.slug ?? ""} className="input" dir="ltr" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="field"><label htmlFor="label-color">رنگ پس‌زمینه</label><input id="label-color" name="color" type="color" defaultValue={editing?.color ?? "#80664F"} className="input h-12 p-1" /></div>
              <div className="field"><label htmlFor="label-text">رنگ متن</label><input id="label-text" name="textColor" type="color" defaultValue={editing?.textColor ?? "#F4EDE3"} className="input h-12 p-1" /></div>
            </div>
            <div className="field"><label htmlFor="label-sort">ترتیب</label><input id="label-sort" name="sortOrder" type="number" defaultValue={editing?.sortOrder ?? 0} className="input" dir="ltr" /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={editing?.isActive ?? true} className="checkbox" /> فعال</label>
            <div className="flex items-center gap-3">
              <button type="submit" className="btn btn-primary">ذخیره</button>
              {editing ? <Link href={adminPath("/labels")} className="btn">انصراف</Link> : null}
              <span className="badge border-0" style={{ backgroundColor: editing?.color ?? "var(--color-accent)", color: editing?.textColor ?? "var(--color-accent-ink)" }}>{editing?.name || "پیش‌نمایش"}</span>
            </div>
          </form>
        </section>

        <div className="admin-table-wrap panel">
          <table className="table min-w-[620px]">
            <thead><tr><th>برچسب</th><th>رنگ</th><th>محصولات</th><th>وضعیت</th><th /></tr></thead>
            <tbody>
              {labels.map((label) => (
                <tr key={label.id}>
                  <td><span className="badge border-0" style={{ backgroundColor: label.color, color: label.textColor }}>{label.name}</span><span className="mt-1 block text-[11px] text-muted" dir="ltr">{label.slug}</span></td>
                  <td className="flex items-center gap-2 py-4"><span className="h-4 w-4 border border-rule" style={{ backgroundColor: label.color }} /><span className="text-[11px]" dir="ltr">{label.color}</span></td>
                  <td className="num text-xs">{toPersianDigits(label._count.assignments)}</td>
                  <td><span className={`badge ${label.isActive ? "badge-success" : "badge"}`}>{label.isActive ? "فعال" : "غیرفعال"}</span></td>
                  <td>
                    <div className="flex items-center gap-3">
                      <Link href={adminPath(`/labels?edit=${label.id}`)} className="text-xs underline underline-offset-4 hover:text-accent">ویرایش</Link>
                      <ConfirmAction action={deleteLabelAction} fields={{ id: label.id }} title="حذف برچسب" description={`برچسب «${label.name}» از همهٔ محصولات حذف شود؟ این کار قیمت محصولات را تغییر نمی‌دهد.`} trigger="حذف" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {labels.length === 0 ? <p className="p-6 text-sm text-muted">هنوز برچسبی ساخته نشده است.</p> : null}
        </div>
      </div>
    </div>
  );
}
