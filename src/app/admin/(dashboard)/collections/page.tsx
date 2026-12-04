import Link from "next/link";
import { db } from "@/lib/db";
import { Alert } from "@/components/ui/primitives";
import { ConfirmAction } from "@/components/admin/confirm-action";
import { COLLECTION_KIND_LABELS } from "@/lib/constants";
import { deleteCollectionAction, saveCollectionAction } from "@/server/actions/admin";
import { adminPath } from "@/lib/admin-path";

export const dynamic = "force-dynamic";

export default async function AdminCollectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; error?: string; saved?: string; deleted?: string }>;
}) {
  const { edit, error, saved, deleted } = await searchParams;
  const collections = await db.collection.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { products: true } } } });
  const editing = edit ? collections.find((collection) => collection.id === edit) : undefined;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">کالکسیون‌ها</h1>
        <p className="mt-1 text-xs text-muted">کالکسیون‌ها در خانه و صفحهٔ کالکسیون‌ها نمایش داده می‌شوند.</p>
      </div>
      {saved ? <Alert tone="success">کالکسیون ذخیره شد.</Alert> : null}
      {deleted ? <Alert tone="success">کالکسیون حذف شد.</Alert> : null}
      {error ? <Alert tone="danger">{error}</Alert> : null}

      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <section className="panel p-5">
          <h2 className="text-lg">{editing ? "ویرایش کالکسیون" : "کالکسیون جدید"}</h2>
          <form action={saveCollectionAction} className="mt-5 grid gap-4">
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
            <div className="field"><label htmlFor="col-title">عنوان</label><input id="col-title" name="title" required defaultValue={editing?.title ?? ""} className="input" /></div>
            <div className="field"><label htmlFor="col-slug">نامک URL</label><input id="col-slug" name="slug" defaultValue={editing?.slug ?? ""} className="input" dir="ltr" /></div>
            <div className="field"><label htmlFor="col-desc">توضیح</label><textarea id="col-desc" name="description" rows={3} defaultValue={editing?.description ?? ""} className="textarea" /></div>
            <div className="field"><label htmlFor="col-image">تصویر (URL)</label><input id="col-image" name="imageUrl" defaultValue={editing?.imageUrl ?? ""} className="input" dir="ltr" /></div>
            <div className="field">
              <label htmlFor="col-kind">نوع</label>
              <select id="col-kind" name="kind" defaultValue={editing?.kind ?? "CONCERN"} className="select">
                {Object.entries(COLLECTION_KIND_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </div>
            <div className="field"><label htmlFor="col-sort">ترتیب</label><input id="col-sort" name="sortOrder" type="number" defaultValue={editing?.sortOrder ?? 0} className="input" dir="ltr" /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={editing?.isActive ?? true} className="checkbox" /> فعال</label>
            <div className="flex gap-2">
              <button type="submit" className="btn btn-primary">ذخیره</button>
              {editing ? <Link href={adminPath("/collections")} className="btn">انصراف</Link> : null}
            </div>
          </form>
        </section>

        <div className="admin-table-wrap panel">
          <table className="table min-w-[620px]">
            <thead><tr><th>عنوان</th><th>نوع</th><th>محصولات</th><th>وضعیت</th><th>عملیات</th></tr></thead>
            <tbody>
              {collections.map((collection) => (
                <tr key={collection.id}>
                  <td className="text-sm">{collection.title}<span className="mt-0.5 block text-[11px] text-muted">{collection.slug}</span></td>
                  <td className="text-xs">{COLLECTION_KIND_LABELS[collection.kind]}</td>
                  <td className="num text-xs">{collection._count.products}</td>
                  <td><span className={`badge ${collection.isActive ? "badge-success" : "badge"}`}>{collection.isActive ? "فعال" : "غیرفعال"}</span></td>
                  <td>
                    <div className="flex items-center gap-3">
                      <Link href={adminPath(`/collections?edit=${collection.id}`)} className="text-xs underline underline-offset-4 hover:text-accent">ویرایش</Link>
                      <ConfirmAction action={deleteCollectionAction} fields={{ id: collection.id }} title="حذف کالکسیون" description="آیا از حذف این کالکسیون مطمئن هستید؟ این عملیات در صورت نداشتن وابستگی انجام می‌شود." trigger="حذف" />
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
