"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";

export function ConfirmAction({
  action,
  fields,
  title,
  description,
  trigger,
  triggerClassName = "text-xs text-muted underline underline-offset-4 hover:text-danger",
  confirmLabel = "تأیید و حذف",
}: {
  action: (formData: FormData) => Promise<unknown>;
  fields: Record<string, string>;
  title: string;
  description: string;
  trigger: string;
  triggerClassName?: string;
  confirmLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const execute = () => {
    const formData = new FormData();
    Object.entries(fields).forEach(([key, value]) => formData.set(key, value));
    startTransition(async () => {
      await action(formData);
      setOpen(false);
    });
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={triggerClassName}>{trigger}</button>
      {open ? (
        <div className="overlay-enter fixed inset-0 z-[500] flex items-center justify-center bg-ink/45 p-4" role="dialog" aria-modal="true" aria-label={title}>
          <div className="toast-enter w-full max-w-sm border border-rule bg-paper p-6">
            <h2 className="text-xl">{title}</h2>
            <p className="mt-3 text-sm leading-7 text-ink-2">{description}</p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="btn btn-sm">انصراف</button>
              <button type="button" disabled={pending} onClick={execute} className="btn btn-sm btn-primary">
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : confirmLabel}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
