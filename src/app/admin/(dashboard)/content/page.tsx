import Link from "next/link";
import { db } from "@/lib/db";
import { Alert } from "@/components/ui/primitives";
import {
  deleteArticleAction,
  deleteBannerAction,
  deletePageAction,
  saveArticleAction,
  saveBannerAction,
  savePageAction,
} from "@/server/actions/admin";

export const dynamic = "force-dynamic";

export default async function AdminContentPage({
  searchParams,
}: {
  searchParams: Promise<{ editBanner?: string; editArticle?: string; editPage?: string; saved?: string; error?: string }>;
}) {
  const { editBanner, editArticle, editPage, saved, error } = await searchParams;
  const [banners, articles, pages] = await Promise.all([
    db.banner.findMany({ orderBy: { sortOrder: "asc" } }),
    db.article.findMany({ orderBy: { createdAt: "desc" } }),
    db.page.findMany({ orderBy: { title: "asc" } }),
  ]);
  const banner = editBanner ? banners.find((item) => item.id === editBanner) : undefined;
  const article = editArticle ? articles.find((item) => item.id === editArticle) : undefined;
  const page = editPage ? pages.find((item) => item.id === editPage) : undefined;

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-3xl">مدیریت محتوا</h1>
        <p className="mt-1 text-xs text-muted">بنرهای صفحهٔ اصلی، مقالات ژورنال و صفحات اطلاعاتی.</p>
      </div>
      {saved ? <Alert tone="success">محتوا ذخیره شد.</Alert> : null}
      {error ? <Alert tone="danger">{error}</Alert> : null}

      <section className="border border-rule bg-card">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rule p-5">
          <div><h2 className="text-xl">بنرهای خانه</h2><p className="mt-1 text-xs text-muted">بنر اول هیرو صفحهٔ اصلی است.</p></div>
          {banner ? <Link href="/admin/content" className="text-xs text-muted underline underline-offset-4">انصراف از ویرایش</Link> : null}
        </div>
        <div className="grid gap-6 p-5 xl:grid-cols-[0.8fr_1.2fr]">
          <form action={saveBannerAction} className="grid content-start gap-4">
            {banner ? <input type="hidden" name="id" value={banner.id} /> : null}
            <div className="field"><label htmlFor="banner-title">عنوان</label><input id="banner-title" name="title" required defaultValue={banner?.title ?? ""} className="input" /></div>
            <div className="field"><label htmlFor="banner-subtitle">زیرعنوان</label><input id="banner-subtitle" name="subtitle" defaultValue={banner?.subtitle ?? ""} className="input" /></div>
            <div className="field"><label htmlFor="banner-image">تصویر (URL)</label><input id="banner-image" name="imageUrl" required defaultValue={banner?.imageUrl ?? "/images/editorial/hero-still.jpg"} className="input" dir="ltr" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="field"><label htmlFor="banner-href">لینک</label><input id="banner-href" name="href" defaultValue={banner?.href ?? "/shop"} className="input" dir="ltr" /></div>
              <div className="field"><label htmlFor="banner-sort">ترتیب</label><input id="banner-sort" name="sortOrder" type="number" defaultValue={banner?.sortOrder ?? 0} className="input" dir="ltr" /></div>
            </div>
            <div className="field"><label htmlFor="banner-placement">محل</label><input id="banner-placement" name="placement" defaultValue={banner?.placement ?? "home"} className="input" dir="ltr" /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={banner?.isActive ?? true} className="checkbox" /> فعال</label>
            <button type="submit" className="btn btn-primary justify-self-start">{banner ? "ذخیرهٔ تغییرات" : "افزودن بنر"}</button>
          </form>
          <div className="admin-table-wrap">
            <table className="table min-w-[480px]">
              <thead><tr><th>عنوان</th><th>ترتیب</th><th>وضعیت</th><th /></tr></thead>
              <tbody>
                {banners.map((item) => (
                  <tr key={item.id}>
                    <td className="text-sm">{item.title}<span className="mt-0.5 block text-[11px] text-muted" dir="ltr">{item.href}</span></td>
                    <td className="num text-xs">{item.sortOrder}</td>
                    <td><span className={`badge ${item.isActive ? "badge-success" : "badge"}`}>{item.isActive ? "فعال" : "غیرفعال"}</span></td>
                    <td>
                      <div className="flex items-center gap-3">
                        <Link href={`/admin/content?editBanner=${item.id}`} className="text-xs underline underline-offset-4 hover:text-accent">ویرایش</Link>
                        <form action={deleteBannerAction}><input type="hidden" name="id" value={item.id} /><button type="submit" className="text-xs text-muted underline underline-offset-4 hover:text-danger">حذف</button></form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="border border-rule bg-card">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rule p-5">
          <div><h2 className="text-xl">مقالات ژورنال</h2><p className="mt-1 text-xs text-muted">متن ساده با پاراگراف‌های جدا شده با خط خالی.</p></div>
          {article ? <Link href="/admin/content" className="text-xs text-muted underline underline-offset-4">انصراف از ویرایش</Link> : null}
        </div>
        <div className="grid gap-6 p-5 xl:grid-cols-[0.8fr_1.2fr]">
          <form action={saveArticleAction} className="grid content-start gap-4">
            {article ? <input type="hidden" name="id" value={article.id} /> : null}
            <div className="field"><label htmlFor="article-title">عنوان</label><input id="article-title" name="title" required defaultValue={article?.title ?? ""} className="input" /></div>
            <div className="field"><label htmlFor="article-slug">نامک URL</label><input id="article-slug" name="slug" defaultValue={article?.slug ?? ""} className="input" dir="ltr" /></div>
            <div className="field"><label htmlFor="article-excerpt">خلاصه</label><textarea id="article-excerpt" name="excerpt" rows={2} required defaultValue={article?.excerpt ?? ""} className="textarea" /></div>
            <div className="field"><label htmlFor="article-body">متن</label><textarea id="article-body" name="body" rows={6} required defaultValue={article?.body ?? ""} className="textarea" /></div>
            <div className="field"><label htmlFor="article-cover">تصویر کاور (URL)</label><input id="article-cover" name="coverImage" defaultValue={article?.coverImage ?? ""} className="input" dir="ltr" /></div>
            <div className="field"><label htmlFor="article-author">نویسنده</label><input id="article-author" name="author" defaultValue={article?.author ?? "تیم VELORA"} className="input" /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isPublished" defaultChecked={article?.isPublished ?? true} className="checkbox" /> منتشرشده</label>
            <button type="submit" className="btn btn-primary justify-self-start">{article ? "ذخیرهٔ تغییرات" : "افزودن مقاله"}</button>
          </form>
          <div className="admin-table-wrap">
            <table className="table min-w-[480px]">
              <thead><tr><th>عنوان</th><th>وضعیت</th><th /></tr></thead>
              <tbody>
                {articles.map((item) => (
                  <tr key={item.id}>
                    <td className="text-sm">{item.title}<span className="mt-0.5 block text-[11px] text-muted" dir="ltr">{item.slug}</span></td>
                    <td><span className={`badge ${item.isPublished ? "badge-success" : "badge"}`}>{item.isPublished ? "منتشرشده" : "پیش‌نویس"}</span></td>
                    <td>
                      <div className="flex items-center gap-3">
                        <Link href={`/admin/content?editArticle=${item.id}`} className="text-xs underline underline-offset-4 hover:text-accent">ویرایش</Link>
                        <form action={deleteArticleAction}><input type="hidden" name="id" value={item.id} /><button type="submit" className="text-xs text-muted underline underline-offset-4 hover:text-danger">حذف</button></form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="border border-rule bg-card">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rule p-5">
          <div><h2 className="text-xl">صفحات اطلاعاتی</h2><p className="mt-1 text-xs text-muted">درباره، تماس، ارسال، بازگشت، حریم خصوصی، شرایط و پرسش‌ها.</p></div>
          {page ? <Link href="/admin/content" className="text-xs text-muted underline underline-offset-4">انصراف از ویرایش</Link> : null}
        </div>
        <div className="grid gap-6 p-5 xl:grid-cols-[0.8fr_1.2fr]">
          <form action={savePageAction} className="grid content-start gap-4">
            {page ? <input type="hidden" name="id" value={page.id} /> : null}
            <div className="field"><label htmlFor="page-title">عنوان</label><input id="page-title" name="title" required defaultValue={page?.title ?? ""} className="input" /></div>
            <div className="field"><label htmlFor="page-slug">نامک URL</label><input id="page-slug" name="slug" required defaultValue={page?.slug ?? ""} className="input" dir="ltr" /></div>
            <div className="field"><label htmlFor="page-body">متن</label><textarea id="page-body" name="body" rows={6} required defaultValue={page?.body ?? ""} className="textarea" /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isPublished" defaultChecked={page?.isPublished ?? true} className="checkbox" /> منتشرشده</label>
            <button type="submit" className="btn btn-primary justify-self-start">{page ? "ذخیرهٔ تغییرات" : "افزودن صفحه"}</button>
          </form>
          <div className="admin-table-wrap">
            <table className="table min-w-[420px]">
              <thead><tr><th>عنوان</th><th>وضعیت</th><th /></tr></thead>
              <tbody>
                {pages.map((item) => (
                  <tr key={item.id}>
                    <td className="text-sm">{item.title}<span className="mt-0.5 block text-[11px] text-muted" dir="ltr">{item.slug}</span></td>
                    <td><span className={`badge ${item.isPublished ? "badge-success" : "badge"}`}>{item.isPublished ? "منتشرشده" : "پیش‌نویس"}</span></td>
                    <td>
                      <div className="flex items-center gap-3">
                        <Link href={`/admin/content?editPage=${item.id}`} className="text-xs underline underline-offset-4 hover:text-accent">ویرایش</Link>
                        <form action={deletePageAction}><input type="hidden" name="id" value={item.id} /><button type="submit" className="text-xs text-muted underline underline-offset-4 hover:text-danger">حذف</button></form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
