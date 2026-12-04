"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteAddressAction, setDefaultAddressAction } from "@/server/actions/account";

export function AddressRowActions({ id, isDefault }: { id: string; isDefault: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-wrap items-center gap-3 text-xs">
      {!isDefault ? (
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            startTransition(async () => {
              const formData = new FormData();
              formData.set("id", id);
              const result = await setDefaultAddressAction(formData);
              if (result?.ok) router.refresh();
              else setError(result?.error ?? "تغییر نشانی ممکن نشد.");
            });
          }}
          className="text-muted underline underline-offset-4 hover:text-accent"
        >
          انتخاب به‌عنوان پیش‌فرض
        </button>
      ) : (
        <span className="text-success">نشانی پیش‌فرض</span>
      )}
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!window.confirm("این نشانی حذف شود؟")) return;
          startTransition(async () => {
            const formData = new FormData();
            formData.set("id", id);
            const result = await deleteAddressAction(formData);
            if (result?.ok) router.refresh();
            else setError(result?.error ?? "حذف نشانی ممکن نشد.");
          });
        }}
        className="text-muted underline underline-offset-4 hover:text-danger"
      >
        حذف
      </button>
      {error ? <span className="text-danger">{error}</span> : null}
    </div>
  );
}
