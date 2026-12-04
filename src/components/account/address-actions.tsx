"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { deleteAddressAction, setDefaultAddressAction } from "@/server/actions/account";

export function AddressRowActions({ id, isDefault }: { id: string; isDefault: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const remove = () => {
    startTransition(async () => {
      const formData = new FormData();
      formData.set("id", id);
      const result = await deleteAddressAction(formData);
      if (result?.ok) {
        setOpen(false);
        router.refresh();
      } else {
        setError(result?.error ?? "حذف نشانی ممکن نشد.");
      }
    });
  };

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
      <button type="button" disabled={pending} onClick={() => setOpen(true)} className="text-muted underline underline-offset-4 hover:text-danger">
        حذف
      </button>
      {error ? <span className="text-danger">{error}</span> : null}
      {open ? (
        <div className="overlay-enter fixed inset-0 z-[500] flex items-center justify-center bg-ink/45 p-4" role="dialog" aria-modal="true" aria-label="حذف نشانی">
          <div className="toast-enter w-full max-w-sm border border-rule bg-paper p-6">
            <h2 className="text-xl">حذف نشانی</h2>
            <p className="mt-3 text-sm leading-7 text-ink-2">این نشانی از حساب شما حذف شود؟</p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="btn btn-sm">انصراف</button>
              <button type="button" disabled={pending} onClick={remove} className="btn btn-sm btn-primary">
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : "تأیید حذف"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
