"use client";

import { useActionState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { applyCouponAction, removeCouponAction, type CartActionState } from "@/server/actions/cart";
import { FormStatus } from "@/components/ui/primitives";
import { toPersianDigits } from "@/lib/text";

export function CouponForm({ appliedCode, discount }: { appliedCode: string | null; discount: number }) {
  const [state, formAction, pending] = useActionState<CartActionState, FormData>(applyCouponAction, null);
  const router = useRouter();
  const [removing, startRemoving] = useTransition();
  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  if (appliedCode) {
    return (
      <div className="flex items-center justify-between gap-3 border border-success/30 bg-success/5 px-3 py-2.5 text-xs">
        <span className="num text-success">
          کد {appliedCode} اعمال شد
          {discount > 0 ? `، ${toPersianDigits(discount.toLocaleString("fa-IR"))} تومان تخفیف` : ""}
        </span>
        <button
          type="button"
          disabled={removing}
          onClick={() => startRemoving(async () => { await removeCouponAction(); router.refresh(); })}
          className="shrink-0 text-muted underline underline-offset-4 hover:text-danger"
        >
          حذف
        </button>
      </div>
    );
  }

  return (
    <form action={formAction} className="grid gap-3">
      <div className="flex gap-2">
        <label htmlFor="coupon-code" className="sr-only">کد تخفیف</label>
        <input id="coupon-code" name="code" className="input h-11 min-h-11 flex-1 uppercase" placeholder="کد تخفیف" autoComplete="off" />
        <button type="submit" disabled={pending} className="btn btn-sm shrink-0">
          {pending ? "بررسی" : "اعمال"}
        </button>
      </div>
      <FormStatus state={state} />
    </form>
  );
}
