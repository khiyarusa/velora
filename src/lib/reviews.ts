import { db } from "@/lib/db";

export async function recomputeProductRating(productId: string) {
  const aggregate = await db.review.aggregate({
    where: { productId, isApproved: true },
    _avg: { rating: true },
    _count: true,
  });

  await db.product.update({
    where: { id: productId },
    data: {
      ratingAverage: aggregate._avg.rating ?? 0,
      ratingCount: aggregate._count,
    },
  });
}
