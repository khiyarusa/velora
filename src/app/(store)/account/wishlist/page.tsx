import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { productCardSelect, toCardData } from "@/lib/products";
import { getStorePromotions } from "@/lib/promotions";
import { ProductCard } from "@/components/store/product-card";
import { WishlistRemoveButton } from "@/components/account/wishlist-remove-button";
import { EmptyState } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "علاقه‌مندی‌ها",
  robots: { index: false, follow: false },
};

export default async function WishlistPage() {
  const user = await requireUser("/account/wishlist");
  const rows = await db.wishlist.findMany({
    where: { userId: user.id, product: { isActive: true, status: "ACTIVE" } },
    include: { product: { select: productCardSelect } },
    orderBy: { createdAt: "desc" },
  });
  const promotions = await getStorePromotions();
  const products = rows.map((row) => toCardData(row.product, promotions)).filter((product) => Boolean(product));

  return (
    <div>
      <div className="flex items-end justify-between gap-4 border-b border-ink pb-3">
        <h2 className="text-2xl">علاقه‌مندی‌ها</h2>
        <span className="num text-xs text-muted">{products.length} محصول</span>
      </div>

      {products.length === 0 ? (
        <EmptyState
          className="mt-6"
          title="لیست علاقه‌مندی‌ها خالی است"
          description="محصولی را که دوست دارید ذخیره کنید تا بعداً راحت‌تر پیدا شود."
          action={<Link href="/shop" className="btn btn-sm">دیدن محصولات</Link>}
        />
      ) : (
        <div className="mt-7 grid grid-cols-1 gap-x-4 gap-y-10 min-[420px]:grid-cols-2 sm:gap-x-6 lg:grid-cols-3">
          {products.map((product) => (
            <div key={product.id}>
              <ProductCard product={product} />
              <WishlistRemoveButton productId={product.id} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
