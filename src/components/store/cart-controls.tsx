"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, Trash2 } from "lucide-react";
import { removeCartItemAction, updateCartItemAction } from "@/server/actions/cart";
import { toPersianDigits } from "@/lib/text";
import { cn } from "@/lib/utils";

export function CartQuantity({ itemId, quantity, stock }: { itemId: string; quantity: number; stock: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const update = (next: number) => {
    startTransition(async () => {
      const result = await updateCartItemAction(itemId, next);
      if (!result?.ok) {
        setError(result?.error ?? "به‌روزرسانی ممکن نشد.");
        return;
      }
      setError(null);
      router.refresh();
    });
  };

  return (
    <div>
      <div className={cn("qty", pending && "opacity-60")}>
        <button type="button" onClick={() => update(quantity - 1)} disabled={pending} aria-label="کاهش تعداد">
          <Minus className="h-3.5 w-3.5" />
        </button>
        <input type="text" inputMode="numeric" value={toPersianDigits(quantity)} readOnly aria-label="تعداد" />
        <button type="button" onClick={() => update(quantity + 1)} disabled={pending || quantity >= stock} aria-label="افزایش تعداد">
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
      {error ? <p className="mt-1 max-w-48 text-[11px] text-danger">{error}</p> : null}
    </div>
  );
}

export function RemoveCartLine({ itemId, label }: { itemId: string; label: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          const result = await removeCartItemAction(itemId);
          if (result?.ok) router.refresh();
        });
      }}
      className="inline-flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-danger disabled:opacity-50"
      aria-label={`حذف ${label} از سبد`}
    >
      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
      حذف
    </button>
  );
}
