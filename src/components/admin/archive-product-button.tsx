"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { archiveProductAction } from "@/server/actions/admin";

export function ArchiveProductButton({ id, active }: { id: string; active: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <span>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (active && !window.confirm("این محصول از فروشگاه آرشیو شود؟ سفارش‌های قبلی حفظ می‌شوند.")) return;
          startTransition(async () => {
            const result = await archiveProductAction(id);
            if (result?.ok) router.refresh();
            else setError(result?.error ?? "عملیات ممکن نشد.");
          });
        }}
        className="text-xs text-muted underline underline-offset-4 hover:text-danger"
      >
        {pending ? "در حال تغییر" : active ? "آرشیو" : "فعال‌سازی"}
      </button>
      {error ? <span className="mt-1 block text-[11px] text-danger">{error}</span> : null}
    </span>
  );
}
