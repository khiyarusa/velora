"use client";

import { useActionState } from "react";
import { ArrowLeft } from "lucide-react";
import { subscribeNewsletterAction, type ActionState } from "@/server/actions/account";
import { FormStatus } from "@/components/ui/primitives";

export function NewsletterForm({ compact = false }: { compact?: boolean }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(subscribeNewsletterAction, null);

  return (
    <div className={compact ? "" : "max-w-md"}>
      <form action={formAction} className="flex items-stretch border-b border-ink pb-1.5">
        <label htmlFor={compact ? "newsletter-footer" : "newsletter"} className="sr-only">ایمیل خبرنامه</label>
        <input
          id={compact ? "newsletter-footer" : "newsletter"}
          type="email"
          name="email"
          required
          autoComplete="email"
          placeholder="ایمیل شما"
          className="h-11 w-full border-0 bg-transparent px-1 text-sm outline-none placeholder:text-muted"
        />
        <button type="submit" disabled={pending} className="flex h-11 items-center gap-2 px-2 text-sm text-ink transition-colors hover:text-accent disabled:opacity-50">
          {pending ? "در حال ثبت" : "عضویت"}
          <ArrowLeft className="h-4 w-4" aria-hidden />
        </button>
      </form>
      <div className="mt-3">
        <FormStatus state={state} />
      </div>
      {!state?.success ? (
        <p className="mt-2 text-xs text-muted">نامه‌های ولورا کم و کوتاه‌اند؛ دربارهٔ روتین، مواد و تازه‌ها.</p>
      ) : null}
    </div>
  );
}
