"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { updateOrderStatusAction, type AdminState } from "@/server/actions/admin";
import { ORDER_STATUS_LABELS } from "@/lib/constants";
import { FormStatus } from "@/components/ui/primitives";

export function OrderStatusForm({ orderId, current, options }: { orderId: string; current: string; options: string[] }) {
  const [state, formAction, pending] = useActionState<AdminState, FormData>(updateOrderStatusAction, null);
  const router = useRouter();

  if (options.length === 0) {
    return <p className="text-xs text-muted">این سفارش در وضعیت نهایی است.</p>;
  }

  return (
    <form
      action={formAction}
      className="grid gap-3"
      onSubmit={() => {
        window.setTimeout(() => router.refresh(), 600);
      }}
    >
      <input type="hidden" name="id" value={orderId} />
      <div className="field">
        <label htmlFor="next-status">تغییر وضعیت از «{ORDER_STATUS_LABELS[current as keyof typeof ORDER_STATUS_LABELS] ?? current}»</label>
        <select id="next-status" name="status" className="select" defaultValue={options[0]}>
          {options.map((status) => <option key={status} value={status}>{ORDER_STATUS_LABELS[status as keyof typeof ORDER_STATUS_LABELS] ?? status}</option>)}
        </select>
      </div>
      <FormStatus state={state} />
      <button type="submit" disabled={pending} className="btn btn-sm btn-primary justify-self-start">{pending ? "در حال ثبت" : "ثبت وضعیت"}</button>
      <p className="text-[11px] leading-6 text-muted">تغییر به «پرداخت‌شده» موجودی را کسر می‌کند. لغو یا مرجوع‌کردن سفارش پرداخت‌شده موجودی را برمی‌گرداند.</p>
    </form>
  );
}
