"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { placeOrderAction, type CheckoutState } from "@/server/actions/checkout";
import { FormStatus } from "@/components/ui/primitives";
import { formatToman } from "@/lib/text";
import { PROVINCES } from "@/lib/constants";
import { cn } from "@/lib/utils";

type ShippingOption = { id: "standard" | "express"; label: string; days: string; price: number };
type AddressDefaults = {
  email?: string;
  fullName?: string;
  phone?: string;
  province?: string;
  city?: string;
  postalCode?: string;
  line1?: string;
  line2?: string;
} | null;
type SummaryLine = { name: string; variantName: string; quantity: number; lineTotal: number; originalLineTotal?: number; promotionTitle?: string | null };

export function CheckoutForm({
  lines,
  subtotal,
  originalSubtotal,
  productDiscount,
  discount,
  couponCode,
  shippingOptions,
  shippingZero,
  freeShippingThreshold,
  taxRate,
  appliedPromotions,
  defaults,
}: {
  lines: SummaryLine[];
  subtotal: number;
  originalSubtotal: number;
  productDiscount: number;
  discount: number;
  couponCode: string | null;
  shippingOptions: ShippingOption[];
  shippingZero: boolean;
  freeShippingThreshold: number;
  taxRate: number;
  appliedPromotions: string[];
  defaults: AddressDefaults;
}) {
  const [state, formAction, pending] = useActionState<CheckoutState, FormData>(placeOrderAction, null);
  const [method, setMethod] = useState<"standard" | "express">("standard");
  const selected = shippingOptions.find((option) => option.id === method) ?? shippingOptions[0];
  const shipping = shippingZero || subtotal >= freeShippingThreshold ? 0 : selected.price;
  const tax = Math.round(((subtotal - discount) * taxRate) / 100);
  const total = Math.max(0, subtotal - discount + shipping + tax);

  return (
    <form action={formAction} className="grid gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:items-start">
      <div className="space-y-10">
        <section aria-labelledby="contact-title">
          <div className="flex items-baseline justify-between gap-4 border-b border-rule pb-3">
            <h2 id="contact-title" className="text-xl">اطلاعات تماس</h2>
            <span className="text-xs text-muted">برای پیگیری سفارش</span>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="field sm:col-span-2">
              <label htmlFor="email">ایمیل</label>
              <input id="email" name="email" type="email" required autoComplete="email" className="input" defaultValue={defaults?.email ?? ""} dir="ltr" />
            </div>
            <div className="field">
              <label htmlFor="fullName">نام و نام خانوادگی گیرنده</label>
              <input id="fullName" name="fullName" required autoComplete="name" className="input" defaultValue={defaults?.fullName ?? ""} />
            </div>
            <div className="field">
              <label htmlFor="phone">شمارهٔ موبایل</label>
              <input id="phone" name="phone" required autoComplete="tel" className="input" defaultValue={defaults?.phone ?? ""} dir="ltr" />
            </div>
          </div>
        </section>

        <section aria-labelledby="address-title">
          <div className="flex items-baseline justify-between gap-4 border-b border-rule pb-3">
            <h2 id="address-title" className="text-xl">نشانی تحویل</h2>
            <span className="text-xs text-muted">تهران و شهرستان</span>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="field">
              <label htmlFor="province">استان</label>
              <select id="province" name="province" required className="select" defaultValue={defaults?.province ?? "تهران"}>
                {PROVINCES.map((province) => <option key={province} value={province}>{province}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="city">شهر</label>
              <input id="city" name="city" required autoComplete="address-level2" className="input" defaultValue={defaults?.city ?? ""} />
            </div>
            <div className="field">
              <label htmlFor="postalCode">کد پستی</label>
              <input id="postalCode" name="postalCode" required inputMode="numeric" autoComplete="postal-code" className="input" defaultValue={defaults?.postalCode ?? ""} dir="ltr" />
            </div>
            <div className="field">
              <label htmlFor="line2">واحد، پلاک تکمیلی (اختیاری)</label>
              <input id="line2" name="line2" autoComplete="address-line2" className="input" defaultValue={defaults?.line2 ?? ""} />
            </div>
            <div className="field sm:col-span-2">
              <label htmlFor="line1">نشانی</label>
              <input id="line1" name="line1" required autoComplete="address-line1" className="input" defaultValue={defaults?.line1 ?? ""} placeholder="خیابان، کوچه، پلاک" />
            </div>
            <div className="field sm:col-span-2">
              <label htmlFor="note">یادداشت برای سفارش (اختیاری)</label>
              <textarea id="note" name="note" className="textarea min-h-24" maxLength={500} placeholder="مثلاً زمان مناسب تحویل" />
            </div>
          </div>
        </section>

        <section aria-labelledby="shipping-title">
          <div className="border-b border-rule pb-3">
            <h2 id="shipping-title" className="text-xl">روش ارسال</h2>
          </div>
          <div className="mt-5 grid gap-3">
            {shippingOptions.map((option) => (
              <label
                key={option.id}
                className={cn("flex cursor-pointer items-center justify-between gap-4 border px-4 py-4 transition-colors", method === option.id ? "border-ink bg-card" : "border-rule hover:border-muted")}
              >
                <span className="flex items-start gap-3">
                  <input type="radio" name="shippingMethod" value={option.id} checked={method === option.id} onChange={() => setMethod(option.id)} className="mt-1 accent-[var(--color-accent)]" />
                  <span>
                    <span className="block text-sm">{option.label}</span>
                    <span className="mt-0.5 block text-xs text-muted">{option.days}</span>
                  </span>
                </span>
                <span className="num text-sm">{subtotal >= freeShippingThreshold ? "رایگان" : formatToman(option.price)}</span>
              </label>
            ))}
          </div>
        </section>

        <section aria-labelledby="payment-title">
          <div className="border-b border-rule pb-3">
            <h2 id="payment-title" className="text-xl">پرداخت</h2>
          </div>
          <div className="mt-5 border border-rule bg-paper-2 p-5">
            <p className="text-sm">پرداخت این نسخه شبیه‌سازی‌شده است.</p>
            <p className="mt-2 text-xs leading-6 text-ink-2">
              هیچ اطلاعات کارت بانکی دریافت یا ذخیره نمی‌شود. در مرحلهٔ بعد یک پرداخت آزمایشی ثبت می‌کنید و سفارش در پایگاه داده با وضعیت پرداخت‌شده ذخیره می‌شود.
            </p>
          </div>
          <label className="mt-4 flex items-start gap-2 text-xs text-ink-2">
            <input type="checkbox" required className="mt-0.5 checkbox" />
            <span>
              با <Link href="/pages/terms" className="link">شرایط استفاده</Link> و{" "}
              <Link href="/pages/returns" className="link">سیاست بازگشت</Link> موافقم.
            </span>
          </label>
        </section>

        <FormStatus state={state} />
      </div>

      <aside className="border border-rule bg-card p-5 lg:sticky lg:top-28">
        <h2 className="text-xl">خلاصهٔ سفارش</h2>
        <ul className="mt-5 divide-y divide-rule border-y border-rule">
          {lines.map((line, index) => (
            <li key={`${line.name}-${index}`} className="flex items-start justify-between gap-4 py-3 text-sm">
              <span>
                <span className="block">{line.name}</span>
                <span className="mt-0.5 block text-xs text-muted">{line.variantName}، {line.quantity} عدد</span>
                {line.promotionTitle ? <span className="mt-0.5 block text-[10px] text-accent">{line.promotionTitle}</span> : null}
              </span>
              <span className="num shrink-0 text-end text-xs">
                {line.originalLineTotal && line.originalLineTotal > line.lineTotal ? <span className="block text-[10px] text-muted line-through">{formatToman(line.originalLineTotal)}</span> : null}
                {formatToman(line.lineTotal)}
              </span>
            </li>
          ))}
        </ul>

        <dl className="mt-5 space-y-2.5 text-sm">
          <div className="flex items-center justify-between"><dt className="text-ink-2">جمع کالاها</dt><dd className="num">{formatToman(originalSubtotal)}</dd></div>
          {productDiscount > 0 ? <div className="flex items-center justify-between text-success"><dt>تخفیف محصولات</dt><dd className="num">− {formatToman(productDiscount)}</dd></div> : null}
          {discount > 0 ? <div className="flex items-center justify-between text-success"><dt>تخفیف سفارش {couponCode ? `(${couponCode})` : ""}</dt><dd className="num">− {formatToman(discount)}</dd></div> : null}
          {tax > 0 ? <div className="flex items-center justify-between"><dt className="text-ink-2">مالیات</dt><dd className="num">{formatToman(tax)}</dd></div> : null}
          <div className="flex items-center justify-between"><dt className="text-ink-2">ارسال</dt><dd className="num">{shipping === 0 ? "رایگان" : formatToman(shipping)}</dd></div>
          <div className="flex items-center justify-between border-t border-ink pt-3 text-base"><dt>مبلغ نهایی</dt><dd className="num font-medium">{formatToman(total)}</dd></div>
        </dl>

        {appliedPromotions.length > 0 ? (
          <p className="mt-3 text-[11px] leading-6 text-muted">کمپین‌های فعال: {appliedPromotions.join("، ")}</p>
        ) : null}
        {!couponCode ? (
          <p className="mt-4 text-xs text-muted">
            کد تخفیف دارید؟ آن را در <Link href="/cart" className="link">سبد خرید</Link> وارد کنید.
          </p>
        ) : null}

        <button type="submit" disabled={pending || lines.length === 0} className="btn btn-primary btn-block mt-6">
          {pending ? "در حال ثبت سفارش" : "ثبت سفارش و پرداخت"}
        </button>
        <p className="mt-3 text-center text-[11px] text-muted">پرداخت شبیه‌سازی‌شده، بدون تراکنش مالی واقعی</p>
      </aside>
    </form>
  );
}
