import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { getCartView } from "@/lib/cart";
import { getShippingMethods } from "@/lib/shipping";
import { formatToman, toPersianDigits } from "@/lib/text";
import { EmptyState } from "@/components/ui/primitives";
import { CartQuantity, RemoveCartLine } from "@/components/store/cart-controls";
import { CouponForm } from "@/components/store/coupon-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "سبد خرید",
  robots: { index: false, follow: false },
};

export default async function CartPage() {
  const [cart, shipping] = await Promise.all([getCartView(), getShippingMethods()]);
  const standard = shipping.standard;

  if (cart.items.length === 0) {
    return (
      <div className="container py-16 sm:py-24">
        <h1 className="text-4xl">سبد خرید</h1>
        <EmptyState
          className="mt-10"
          title="سبد خرید خالی است"
          description="از کالکسیون‌ها شروع کنید یا پرفروش‌ها را ببینید."
          action={<Link href="/shop" className="btn btn-primary">دیدن محصولات</Link>}
        />
      </div>
    );
  }

  const remaining = Math.max(0, cart.shippingThreshold - cart.subtotal);

  return (
    <div className="container py-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl">سبد خرید</h1>
          <p className="mt-1 text-xs text-muted">{toPersianDigits(cart.count)} قلم کالا</p>
        </div>
        <Link href="/shop" className="link-quiet text-sm">ادامهٔ خرید</Link>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.5fr_0.7fr] lg:gap-16">
        <section aria-label="اقلام سبد">
          <ul className="border-t border-ink">
            {cart.items.map((item) => (
              <li key={item.id} className="grid gap-4 border-b border-rule py-6 sm:grid-cols-[110px_1fr_auto]">
                <Link href={`/product/${item.slug}`} className="relative block aspect-[4/5] w-24 overflow-hidden bg-paper-2">
                  <Image src={item.image} alt={item.imageAlt} width={240} height={300} sizes="96px" className="h-full w-full object-cover" />
                </Link>
                <div className="min-w-0">
                  <p className="text-[11px] text-muted">{item.variantName}</p>
                  <h2 className="mt-1 text-lg font-normal">
                    <Link href={`/product/${item.slug}`} className="hover:text-accent">{item.name}</Link>
                  </h2>
                  <p className="mt-1 text-xs text-muted">
                    قیمت واحد: <span className="num">{formatToman(item.unitPrice)}</span>
                    {item.originalUnitPrice > item.unitPrice ? <span className="num ms-2 text-[11px] line-through">{formatToman(item.originalUnitPrice)}</span> : null}
                  </p>
                  {item.promotionTitle ? <p className="mt-1 text-[11px] text-accent">{item.promotionTitle}</p> : null}
                  {!item.available ? (
                    <p className="mt-2 text-xs text-danger">{item.issue}</p>
                  ) : (
                    <div className="mt-3 flex items-center gap-4">
                      <CartQuantity itemId={item.id} quantity={item.quantity} stock={item.stock} />
                      <RemoveCartLine itemId={item.id} label={item.name} />
                    </div>
                  )}
                  {!item.available ? <div className="mt-3"><RemoveCartLine itemId={item.id} label={item.name} /></div> : null}
                </div>
                <div className="text-start sm:text-end">
                  {item.originalLineTotal > item.lineTotal ? <p className="num text-[11px] text-muted line-through">{formatToman(item.originalLineTotal)}</p> : null}
                  <p className="num text-sm">{formatToman(item.lineTotal)}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-6 border border-rule bg-paper-2 p-4">
            <div className="flex items-center justify-between gap-4 text-xs">
              <span>{cart.freeShipping ? "ارسال این سفارش رایگان است." : `${formatToman(remaining)} تا ارسال رایگان`}</span>
              <span className="num text-muted">{formatToman(Math.min(cart.subtotal, cart.shippingThreshold))} از {formatToman(cart.shippingThreshold)}</span>
            </div>
            <div className="mt-2 h-1.5 w-full bg-rule" aria-hidden>
              <div className="h-full bg-accent" style={{ width: `${Math.min(100, (cart.subtotal / cart.shippingThreshold) * 100)}%` }} />
            </div>
          </div>
        </section>

        <aside className="border border-rule bg-card p-5 lg:sticky lg:top-28 lg:self-start" aria-label="خلاصهٔ سفارش">
          <h2 className="text-xl">خلاصهٔ سفارش</h2>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between"><dt className="text-ink-2">جمع کالاها</dt><dd className="num">{formatToman(cart.originalSubtotal)}</dd></div>
            {cart.productDiscount > 0 ? <div className="flex items-center justify-between text-success"><dt>تخفیف محصولات</dt><dd className="num">− {formatToman(cart.productDiscount)}</dd></div> : null}
            {cart.couponDiscount > 0 ? <div className="flex items-center justify-between text-success"><dt>کد {cart.couponCode ?? ""}</dt><dd className="num">− {formatToman(cart.couponDiscount)}</dd></div> : null}
            {cart.orderDiscount > 0 ? <div className="flex items-center justify-between text-success"><dt>کمپین سفارش</dt><dd className="num">− {formatToman(cart.orderDiscount)}</dd></div> : null}
            {cart.shippingDiscount > 0 ? <div className="flex items-center justify-between text-success"><dt>تخفیف ارسال</dt><dd className="num">− {formatToman(cart.shippingDiscount)}</dd></div> : null}
            {cart.tax > 0 ? <div className="flex items-center justify-between"><dt className="text-ink-2">مالیات</dt><dd className="num">{formatToman(cart.tax)}</dd></div> : null}
            <div className="flex items-center justify-between"><dt className="text-ink-2">برآورد ارسال ({standard.label})</dt><dd className="num">{cart.shipping === 0 ? "رایگان" : formatToman(cart.shipping)}</dd></div>
            <div className="flex items-center justify-between border-t border-ink pt-3 text-base"><dt>جمع نهایی</dt><dd className="num font-medium">{formatToman(cart.total)}</dd></div>
          </dl>
          <p className="mt-3 text-[11px] text-muted">هزینهٔ نهایی در مرحلهٔ پرداخت بر اساس روش ارسال انتخاب‌شده محاسبه می‌شود.</p>

          <div className="mt-6">
            <CouponForm appliedCode={cart.couponCode} discount={cart.couponDiscount} />
            {!cart.couponCode && cart.couponMessage ? <p className="mt-2 text-xs text-danger">{cart.couponMessage}</p> : null}
            {cart.appliedPromotions.length > 0 ? (
              <ul className="mt-3 space-y-1 border-t border-rule pt-3 text-[11px] text-muted">
                {cart.appliedPromotions.map((promotion) => (
                  <li key={promotion.id} className="flex items-center justify-between gap-2">
                    <span>{promotion.title}</span>
                    {promotion.amount > 0 ? <span className="num">− {formatToman(promotion.amount)}</span> : null}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          {cart.hasIssues ? (
            <p className="mt-5 border border-danger/30 bg-danger/5 p-3 text-xs leading-6 text-danger">
              یکی از اقلام سبد ناموجود است. برای ادامه، آن را حذف کنید یا تعداد را کم کنید.
            </p>
          ) : null}

          <Link href="/checkout" aria-disabled={cart.hasIssues} className={`btn btn-primary btn-block mt-6 ${cart.hasIssues ? "pointer-events-none opacity-45" : ""}`}>
            ادامهٔ فرآیند خرید
            <ArrowLeft className="h-4 w-4" aria-hidden />
          </Link>
          <p className="mt-4 flex items-center justify-center gap-2 text-center text-[11px] text-muted">
            <LockKeyhole className="h-3.5 w-3.5" strokeWidth={1.5} /> پرداخت شبیه‌سازی‌شده، بدون اطلاعات کارت
          </p>
        </aside>
      </div>
    </div>
  );
}
