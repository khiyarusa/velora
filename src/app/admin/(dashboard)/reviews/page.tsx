import Link from "next/link";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/text";
import { Rating } from "@/components/ui/price";
import { Alert } from "@/components/ui/primitives";
import { moderateReviewAction } from "@/server/actions/admin";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { saved, error } = await searchParams;
  const reviews = await db.review.findMany({
    orderBy: [{ isApproved: "asc" }, { createdAt: "desc" }],
    include: { product: { select: { name: true, slug: true } }, user: { select: { name: true, email: true } } },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">دیدگاه‌ها</h1>
        <p className="mt-1 text-xs text-muted">دیدگاه‌های در انتظار بازبینی اول نمایش داده می‌شوند. میانگین امتیاز پس از هر تغییر دوباره محاسبه می‌شود.</p>
      </div>
      {saved ? <Alert tone="success">دیدگاه به‌روزرسانی شد.</Alert> : null}
      {error ? <Alert tone="danger">{error}</Alert> : null}

      <div className="space-y-3">
        {reviews.map((review) => (
          <article key={review.id} className={`border bg-card p-5 ${review.isApproved ? "border-rule" : "border-warning/50"}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-sm">{review.user.name}</span>
                  <Rating value={review.rating} showCount={false} />
                  <span className={`badge ${review.isApproved ? "badge-success" : "badge-warning"}`}>{review.isApproved ? "منتشرشده" : "در انتظار"}</span>
                  {review.isDemo ? <span className="badge">نمایشی</span> : null}
                </div>
                <Link href={`/product/${review.product.slug}#reviews`} className="mt-1 block text-xs text-muted hover:text-accent">{review.product.name}</Link>
              </div>
              <time className="text-[11px] text-muted">{formatDate(review.createdAt, true)}</time>
            </div>
            {review.title ? <h2 className="mt-3 text-base font-medium">{review.title}</h2> : null}
            <p className="mt-1 text-sm leading-7 text-ink-2">{review.body}</p>
            <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-rule pt-3">
              {!review.isApproved ? (
                <form action={moderateReviewAction}>
                  <input type="hidden" name="id" value={review.id} />
                  <input type="hidden" name="action" value="approve" />
                  <button type="submit" className="text-xs text-success underline underline-offset-4">تأیید و انتشار</button>
                </form>
              ) : (
                <form action={moderateReviewAction}>
                  <input type="hidden" name="id" value={review.id} />
                  <input type="hidden" name="action" value="reject" />
                  <button type="submit" className="text-xs text-muted underline underline-offset-4">لغو انتشار</button>
                </form>
              )}
              <form action={moderateReviewAction}>
                <input type="hidden" name="id" value={review.id} />
                <input type="hidden" name="action" value="delete" />
                <button type="submit" className="text-xs text-danger underline underline-offset-4">حذف</button>
              </form>
              <span className="text-[11px] text-muted" dir="ltr">{review.user.email}</span>
            </div>
          </article>
        ))}
        {reviews.length === 0 ? <p className="border border-rule bg-card p-6 text-sm text-muted">دیدگاهی ثبت نشده است.</p> : null}
      </div>
    </div>
  );
}
