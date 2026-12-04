import Link from "next/link";
import { db } from "@/lib/db";
import { Alert } from "@/components/ui/primitives";
import { deleteBrandAction, saveBrandAction } from "@/server/actions/admin";

export const dynamic = "force-dynamic";

export default async function AdminBrandsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; error?: string; saved?: string; deleted?: string }>;
}) {
  const { edit, error, saved, deleted } = await searchParams;
  const brands = await db.brand.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { products: true } } } });
  const editing = edit ? brands.find((brand) => brand.id === edit) : undefined;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">برندها</h1>
        <p className="mt-1 text-xs text-muted">برندهای خانهٔ ولورا؛ برای فیلتر فروشگاه استفاده می‌شوند.</p>
      </div>
      {saved ? <Alert tone="success">برند ذخیره شد.</Alert> : null}
      {deleted ? <Alert tone="success">برند حذف شد.</Alert> : null}
      {error ? <Alert tone="danger">{error}</Alert> : null}

      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <section className="border border-rule bg-card p-5">
          <h2 className="text-lg">{editing ? "ویرایش برند" : "برند جدید"}</h2>
          <form action={saveBrandAction} className="mt-5 grid gap-4">
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
            <div className="field"><label htmlFor="brand-name">نام</label><input id="brand-name" name="name" required defaultValue={editing?.name ?? ""} className="input" /></div>
            <div className="field"><label htmlFor="brand-slug">نامک URL</label><input id="brand-slug" name="slug" defaultValue={editing?.slug ?? ""} className="input" dir="ltr" /></div>
            <div className="field"><label htmlFor="brand-desc">توضیح</label><textarea id="brand-desc" name="description" rows={3} defaultValue={editing?.description ?? ""} className="textarea" /></div>
            <div className="field"><label htmlFor="brand-country">کشور</label><input id="brand-country" name="country" defaultValue={editing?.country ?? ""} className="input" /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={editing?.isActive ?? true} className="checkbox" /> فعال</label>
            <div className="flex gap-2">
              <button type="submit" className="btn btn-primary">ذخیره</button>
              {editing ? <Link href="/admin/brands" className="btn">انصراف</Link> : null}
            </div>
          </form>
        </section>

        <div className="admin-table-wrap border border-rule bg-card">
          <table className="table min-w-[560px]">
            <thead><tr><th>برند</th><th>کشور</th><th>محصولات</th><th>وضعیت</th><th>عملیات</th></tr></thead>
            <tbody>
              {brands.map((brand) => (
                <tr key={brand.id}>
                  <td className="text-sm">{brand.name}<span className="mt-0.5 block text-[11px] text-muted">{brand.description}</span></td>
                  <td className="text-xs">{brand.country ?? "ثبت نشده"}</td>
                  <td className="num text-xs">{brand._count.products}</td>
                  <td><span className={`badge ${brand.isActive ? "badge-success" : "badge"}`}>{brand.isActive ? "فعال" : "غیرفعال"}</span></td>
                  <td>
                    <div className="flex items-center gap-3">
                      <Link href={`/admin/brands?edit=${brand.id}`} className="text-xs underline underline-offset-4 hover:text-accent">ویرایش</Link>
                      <form action={deleteBrandAction}>
                        <input type="hidden" name="id" value={brand.id} />
                        <button type="submit" disabled={brand._count.products > 0} className="text-xs text-muted underline underline-offset-4 hover:text-danger disabled:opacity-40">حذف</button>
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
