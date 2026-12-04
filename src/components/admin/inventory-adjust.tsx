"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { adjustInventoryAction, type AdminState } from "@/server/actions/admin";
import { FormStatus } from "@/components/ui/primitives";

export function InventoryAdjust({ variantId, name, stock }: { variantId: string; name: string; stock: number }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<AdminState, FormData>(adjustInventoryAction, null);
  const router = useRouter();
  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="text-xs underline underline-offset-4 hover:text-accent">تغییر موجودی</button>
      {open ? (
        <div className="overlay-enter fixed inset-0 z-[500] flex items-center justify-center bg-ink/45 p-4" role="dialog" aria-modal="true" aria-label={`تغییر موجودی ${name}`}>
          <div className="toast-enter w-full max-w-md border border-rule bg-paper p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl">تغییر موجودی</h2>
                <p className="mt-1 text-xs text-muted">{name}، موجودی فعلی: {stock}</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="text-sm text-muted">بستن</button>
            </div>
            <form action={formAction} className="mt-5 grid gap-4">
              <input type="hidden" name="variantId" value={variantId} />
              <div className="grid grid-cols-2 gap-3">
                <div className="field">
                  <label htmlFor={`mode-${variantId}`}>نوع</label>
                  <select id={`mode-${variantId}`} name="mode" className="select" defaultValue="add">
                    <option value="add">افزایش</option>
                    <option value="remove">کاهش</option>
                    <option value="set">تنظیم دقیق</option>
                  </select>
                </div>
                <div className="field"><label htmlFor={`quantity-${variantId}`}>تعداد</label><input id={`quantity-${variantId}`} name="quantity" type="number" min={0} required className="input" dir="ltr" /></div>
              </div>
              <div className="field"><label htmlFor={`reason-${variantId}`}>دلیل</label><input id={`reason-${variantId}`} name="reason" className="input" defaultValue="admin.adjust" /></div>
              <div className="field"><label htmlFor={`note-${variantId}`}>یادداشت</label><input id={`note-${variantId}`} name="note" className="input" placeholder="مثلاً اصلاح شمارش انبار" /></div>
              <FormStatus state={state} />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setOpen(false)} className="btn btn-sm">انصراف</button>
                <button type="submit" disabled={pending} className="btn btn-sm btn-primary">{pending ? "در حال ثبت" : "ثبت تغییر"}</button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
