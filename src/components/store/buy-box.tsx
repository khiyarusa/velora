"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { addToCartAction } from "@/server/actions/cart";
import { formatToman, toPersianDigits } from "@/lib/text";
import { discountPercent } from "@/lib/text";
import { cn } from "@/lib/utils";
import { WishlistButton } from "@/components/store/quick-add";

type Variant = {
  id: string;
  name: string;
  price: number;
  originalPrice: number;
  compareAtPrice: number | null;
  promotionTitle: string | null;
  imageUrl: string | null;
  stock: number;
};

export function BuyBox({
  productId,
  variants,
  wishlistActive,
  freeShippingThreshold,
  returnsDays,
}: {
  productId: string;
  variants: Variant[];
  wishlistActive: boolean;
  freeShippingThreshold: number;
  returnsDays: string;
}) {
  const router = useRouter();
  const initial = variants.find((variant) => variant.stock > 0) ?? variants[0];
  const [selectedId, setSelectedId] = useState(initial?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  const selected = useMemo(() => variants.find((variant) => variant.id === selectedId) ?? initial, [selectedId, variants, initial]);
  const percent = selected ? discountPercent(selected.price, selected.compareAtPrice) : null;
  const canBuy = Boolean(selected && selected.stock > 0);

  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-2">
        <span className="num text-2xl font-medium">{formatToman(selected?.price ?? variants[0]?.price ?? 0)}</span>
        {selected && selected.originalPrice > selected.price ? (
          <>
            <span className="num text-sm text-muted line-through">{formatToman(selected.originalPrice)}</span>
            <span className="badge badge-accent">{percent}٪ تخفیف</span>
          </>
        ) : selected?.compareAtPrice && percent ? (
          <>
            <span className="num text-sm text-muted line-through">{formatToman(selected.compareAtPrice)}</span>
            <span className="badge badge-accent">{percent}٪ تخفیف</span>
          </>
        ) : null}
      </div>

      {selected?.promotionTitle ? (
        <p className="mt-3 text-xs text-accent">کمپین فعال: {selected.promotionTitle}</p>
      ) : null}

      {variants.length > 1 ? (
        <fieldset className="mt-7">
          <legend className="mb-3 text-sm">انتخاب گزینه</legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((variant) => {
              const active = variant.id === selected?.id;
              return (
                <label
                  key={variant.id}
                  className={cn(
                    "relative flex min-h-11 cursor-pointer items-center gap-2 border px-4 py-2 text-sm transition-colors",
                    active ? "border-ink bg-ink text-paper" : "border-rule bg-card hover:border-ink",
                    variant.stock <= 0 && "opacity-55",
                  )}
                >
                  <input
                    type="radio"
                    name="variant"
                    value={variant.id}
                    checked={active}
                    onChange={() => {
                      setSelectedId(variant.id);
                      setQuantity(1);
                      setAdded(false);
                      setMessage(null);
                    }}
                    className="sr-only"
                  />
                  {variant.imageUrl ? <img src={variant.imageUrl} alt="" className="h-7 w-7 object-cover" /> : null}
                  <span>{variant.name}</span>
                  {variant.stock <= 0 ? <span className="text-[11px] opacity-70">ناموجود</span> : null}
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : (
        <p className="mt-4 text-sm text-muted">حجم: {selected?.name}</p>
      )}

      <div className="mt-7 flex flex-wrap items-center gap-3">
        <div className="qty" aria-label="تعداد">
          <button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} disabled={quantity <= 1} aria-label="کاهش تعداد">
            <Minus className="h-3.5 w-3.5" />
          </button>
          <input type="text" inputMode="numeric" value={toPersianDigits(quantity)} readOnly aria-label="تعداد" />
          <button type="button" onClick={() => setQuantity((value) => Math.min(selected?.stock ?? 1, 10, value + 1))} disabled={quantity >= (selected?.stock ?? 1)} aria-label="افزایش تعداد">
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
        <button
          type="button"
          disabled={!canBuy || pending}
          onClick={() => {
            if (!selected) return;
            startTransition(async () => {
              const result = await addToCartAction({ productId, variantId: selected.id, quantity });
              if (result?.ok) {
                setAdded(true);
                setMessage(result.message ?? "به سبد خرید اضافه شد.");
                router.refresh();
              } else {
                setAdded(false);
                setMessage(result?.error ?? "افزودن به سبد ممکن نشد.");
              }
            });
          }}
          className="btn btn-primary min-w-40 flex-1 sm:flex-none"
          aria-live="polite"
        >
          {pending ? "در حال افزودن" : added ? <><Check className="h-4 w-4" /> در سبد</> : <><ShoppingBag className="h-4 w-4" /> افزودن به سبد</>}
        </button>
      </div>

      <p className="mt-3 min-h-5 text-xs text-ink-2" aria-live="polite">
        {message ?? (canBuy ? `موجود در انبار${selected && selected.stock <= 5 ? `، ${toPersianDigits(selected.stock)} عدد باقی مانده` : ""}` : "این گزینه فعلاً ناموجود است.")}
      </p>
      {added ? (
        <Link href="/cart" className="link mt-1 inline-block text-xs">دیدن سبد خرید</Link>
      ) : null}

      <div className="mt-7">
        <WishlistButton productId={productId} initialActive={wishlistActive} />
      </div>

      <dl className="mt-7 grid gap-3 border-t border-rule pt-5 text-xs text-ink-2">
        <div className="flex items-center justify-between gap-4">
          <dt>ارسال رایگان</dt>
          <dd>برای سفارش‌های بالای {formatToman(freeShippingThreshold)}</dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt>بازگشت</dt>
          <dd>تا {toPersianDigits(returnsDays)} روز برای محصول بازنشده</dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt>پرداخت</dt>
          <dd>شبیه‌سازی‌شده، بدون دریافت اطلاعات کارت</dd>
        </div>
      </dl>
    </div>
  );
}
