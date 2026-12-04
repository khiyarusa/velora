import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/text";
import { Rating } from "@/components/ui/price";
import { EmptyState } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "دیدگاه‌های من",
  robots: { index: false, follow: false },
};

export default async function AccountReviewsPage() {
  const user = await requireUser("/account/reviews");
  const reviews = await db.review.findMany({
    where: { userId: user.id },
    include: { product: { select: { name: true, slug: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <div className="flex items-end justify-between gap-4 border-b border-ink pb-3">
        <h2 className="text-2xl">دیدگاه‌های من</h2>
        <span className="num text-xs text-muted">{reviews.length} دیدگاه</span>
      </div>

      {reviews.length === 0 ? (
        <EmptyState className="mt-6" title="هنوز دیدگاهی ننوشته‌اید" description="تجربه‌تان از یک محصول را با دیگران به اشتراک بگذارید." action={<Link href="/shop" className="btn btn-sm">دیدن محصولات</Link>} />
      ) : (
        <ul className="divide-y divide-rule">
          {reviews.map((review) => (
            <li key={review.id} className="py-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link href={`/product/${review.product.slug}#reviews`} className="text-sm hover:text-accent">{review.product.name}</Link>
                  <div className="mt-1 flex items-center gap-3">
                    <Rating value={review.rating} showCount={false} />
                    <span className={`badge ${review.isApproved ? "badge-success" : "badge-warning"}`}>{review.isApproved ? "منتشرشده" : "در انتظار بازبینی"}</span>
                  </div>
                </div>
                <time className="text-xs text-muted">{formatDate(review.createdAt)}</time>
              </div>
              {review.title ? <p className="mt-2 text-sm font-medium">{review.title}</p> : null}
              <p className="mt-1 line-clamp-2 text-sm text-ink-2">{review.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
