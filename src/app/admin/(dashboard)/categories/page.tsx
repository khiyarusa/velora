import Link from "next/link";
import { db } from "@/lib/db";
import { Alert } from "@/components/ui/primitives";
import { ConfirmAction } from "@/components/admin/confirm-action";
import { deleteCategoryAction, saveCategoryAction } from "@/server/actions/admin";
import { adminPath } from "@/lib/admin-path";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; error?: string; saved?: string; deleted?: string }>;
}) {
  const { edit, error, saved, deleted } = await searchParams;
  const categories = await db.category.findMany({ orderBy: [{ parentId: "asc" }, { sortOrder: "asc" }], include: { _count: { select: { products: true } }, parent: { select: { name: true } } } });
  const editing = edit ? categories.find((category) => category.id === edit) : undefined;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">دسته‌بندی‌ها</h1>
        <p className="mt-1 text-xs text-muted">ساختار اصلی فروشگاه. حذف دسته‌بندی دارای محصول مجاز نیست.</p>
      </div>

      {saved ? <Alert tone="success">دسته‌بندی ذخیره شد.</Alert> : null}
      {deleted ? <Alert tone="success">دسته‌بندی حذف شد.</Alert> : null}
      {error ? <Alert tone="danger">{error}</Alert> : null}

      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <section className="panel p-5">
          <h2 className="text-lg">{editing ? "ویرایش دسته‌بندی" : "دسته‌بندی جدید"}</h2>
          <form action={saveCategoryAction} className="mt-5 grid gap-4">
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
            <div className="field"><label htmlFor="cat-name">نام</label><input id="cat-name" name="name" required defaultValue={editing?.name ?? ""} className="input" /></div>
            <div className="field"><label htmlFor="cat-slug">نامک URL</label><input id="cat-slug" name="slug" defaultValue={editing?.slug ?? ""} className="input" dir="ltr" /></div>
            <div className="field"><label htmlFor="cat-desc">توضیح</label><textarea id="cat-desc" name="description" rows={3} defaultValue={editing?.description ?? ""} className="textarea" /></div>
            <div className="field"><label htmlFor="cat-image">تصویر (URL)</label><input id="cat-image" name="imageUrl" defaultValue={editing?.imageUrl ?? ""} className="input" dir="ltr" /></div>
            <div className="field">
              <label htmlFor="cat-parent">دستهٔ والد</label>
              <select id="cat-parent" name="parentId" defaultValue={editing?.parentId ?? ""} className="select">
                <option value="">دسته‌بندی اصلی</option>
                {categories.filter((category) => category.id !== editing?.id).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </div>
            <div className="field"><label htmlFor="cat-sort">ترتیب نمایش</label><input id="cat-sort" name="sortOrder" type="number" defaultValue={editing?.sortOrder ?? 0} className="input" dir="ltr" /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={editing?.isActive ?? true} className="checkbox" /> فعال</label>
            <div className="flex gap-2">
              <button type="submit" className="btn btn-primary">ذخیره</button>
              {editing ? <Link href={adminPath("/categories")} className="btn">انصراف</Link> : null}
            </div>
          </form>
        </section>

        <div className="admin-table-wrap panel">
          <table className="table min-w-[600px]">
            <thead><tr><th>نام</th><th>نامک</th><th>محصولات</th><th>وضعیت</th><th>عملیات</th></tr></thead>
            <tbody>
              {categories.map((category) => (
                <tr key={category.id}>
                  <td className="text-sm">{category.name}<span className="mt-0.5 block text-[11px] text-muted">{category.parent ? `زیر ${category.parent.name}` : category.description}</span></td>
                  <td className="text-xs" dir="ltr">{category.slug}</td>
                  <td className="num text-xs">{category._count.products}</td>
                  <td><span className={`badge ${category.isActive ? "badge-success" : "badge"}`}>{category.isActive ? "فعال" : "غیرفعال"}</span></td>
                  <td>
                    <div className="flex items-center gap-3">
                      <Link href={adminPath(`/categories?edit=${category.id}`)} className="text-xs underline underline-offset-4 hover:text-accent">ویرایش</Link>
                      <ConfirmAction action={deleteCategoryAction} fields={{ id: category.id }} title="حذف دسته‌بندی" description="آیا از حذف این دسته‌بندی مطمئن هستید؟ این عملیات در صورت نداشتن وابستگی انجام می‌شود." trigger="حذف" />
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
