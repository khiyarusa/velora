"use client";

import { useActionState } from "react";
import { CreditCard, LockKeyhole } from "lucide-react";
import { payOrderAction, type CheckoutState } from "@/server/actions/checkout";
import { FormStatus } from "@/components/ui/primitives";

export function SimulatedPaymentForm({ token, amountLabel }: { token: string; amountLabel: string }) {
  const [state, formAction, pending] = useActionState<CheckoutState, FormData>(payOrderAction, null);

  return (
    <form action={formAction} className="border border-rule bg-card p-6">
      <input type="hidden" name="token" value={token} />
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center border border-rule"><CreditCard className="h-5 w-5" strokeWidth={1.4} /></span>
        <div>
          <p className="text-sm">درگاه پرداخت شبیه‌سازی‌شده</p>
          <p className="mt-0.5 text-xs text-muted">مبلغ قابل پرداخت: <span className="num">{amountLabel}</span></p>
        </div>
      </div>

      <div className="mt-6 grid gap-3 border border-dashed border-rule bg-paper-2 p-4 text-xs text-ink-2">
        <p className="flex items-center gap-2"><LockKeyhole className="h-4 w-4" strokeWidth={1.5} /> این صفحه هیچ اطلاعات کارت بانکی نمی‌گیرد.</p>
        <p>با زدن دکمهٔ زیر، یک تراکنش آزمایشی موفق ثبت می‌شود و موجودی محصولات از انبار کسر می‌گردد.</p>
      </div>

      <FormStatus state={state} />

      <button type="submit" disabled={pending} className="btn btn-primary btn-block mt-5">
        {pending ? "در حال پردازش" : "تأیید پرداخت آزمایشی"}
      </button>
    </form>
  );
}
