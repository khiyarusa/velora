"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cancelOrderAction } from "@/server/actions/account";

export function CancelOrderButton({ orderId, compact = false }: { orderId: string; compact?: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!window.confirm("این سفارش لغو شود؟ این کار قابل بازگشت نیست.")) return;
          startTransition(async () => {
            const result = await cancelOrderAction(orderId);
            if (result?.ok) router.refresh();
            else setError(result?.error ?? "لغو سفارش ممکن نشد.");
          });
        }}
        className={compact ? "text-xs text-muted underline underline-offset-4 hover:text-danger" : "btn btn-sm"}
      >
        {pending ? "در حال لغو" : "لغو سفارش"}
      </button>
      {error ? <p className="mt-1 text-xs text-danger">{error}</p> : null}
    </div>
  );
}
