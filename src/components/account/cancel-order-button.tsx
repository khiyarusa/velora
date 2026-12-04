"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { cancelOrderAction } from "@/server/actions/account";

export function CancelOrderButton({ orderId, compact = false }: { orderId: string; compact?: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const cancel = () => {
    startTransition(async () => {
      const result = await cancelOrderAction(orderId);
      if (result?.ok) {
        setOpen(false);
        router.refresh();
      } else {
        setError(result?.error ?? "لغو سفارش ممکن نشد.");
      }
    });
  };

  return (
    <div>
      <button type="button" disabled={pending} onClick={() => setOpen(true)} className={compact ? "text-xs text-muted underline underline-offset-4 hover:text-danger" : "btn btn-sm"}>
        {pending ? "در حال لغو" : "لغو سفارش"}
      </button>
      {error ? <p className="mt-1 text-xs text-danger">{error}</p> : null}
      {open ? (
        <div className="overlay-enter fixed inset-0 z-[500] flex items-center justify-center bg-ink/45 p-4" role="dialog" aria-modal="true" aria-label="لغو سفارش">
          <div className="toast-enter w-full max-w-sm border border-rule bg-paper p-6">
            <h2 className="text-xl">لغو سفارش</h2>
            <p className="mt-3 text-sm leading-7 text-ink-2">این سفارش لغو شود؟ اگر پرداخت انجام شده باشد، موجودی در فرآیند بازگشت بررسی می‌شود. این کار از حساب شما قابل بازگشت نیست.</p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="btn btn-sm">انصراف</button>
              <button type="button" disabled={pending} onClick={cancel} className="btn btn-sm btn-primary">
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : "تأیید لغو"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
