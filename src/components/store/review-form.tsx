"use client";

import { useActionState, useState } from "react";
import { Star } from "lucide-react";
import { submitReviewAction, type ActionState } from "@/server/actions/account";
import { FormStatus } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { toPersianDigits } from "@/lib/text";

export function ReviewForm({
  productId,
  productSlug,
  initial,
}: {
  productId: string;
  productSlug: string;
  initial?: { rating: number; title: string | null; body: string; isApproved: boolean } | null;
}) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(submitReviewAction, null);
  const [rating, setRating] = useState(initial?.rating ?? 5);

  return (
    <div className="border border-rule bg-card p-5 sm:p-6">
      <h3 className="text-lg">{initial ? "ویرایش دیدگاه شما" : "دیدگاه خود را بنویسید"}</h3>
      {initial && !initial.isApproved ? (
        <p className="mt-2 text-xs text-muted">دیدگاه قبلی شما در انتظار بازبینی است. با ارسال دوباره، جایگزین می‌شود.</p>
      ) : null}
      <form action={formAction} className="mt-5 grid gap-4">
        <input type="hidden" name="productId" value={productId} />
        <input type="hidden" name="slug" value={productSlug} />
        <input type="hidden" name="rating" value={rating} />
        <fieldset>
          <legend className="mb-2 text-sm">امتیاز شما</legend>
          <div className="flex items-center gap-1" dir="ltr">
            {[1, 2, 3, 4, 5].map((value) => (
              <button key={value} type="button" onClick={() => setRating(value)} aria-label={`${value} ستاره`} aria-pressed={rating === value}>
                <Star className={cn("h-6 w-6 transition-colors", value <= rating ? "fill-accent text-accent" : "text-rule hover:text-muted")} strokeWidth={1.3} />
              </button>
            ))}
            <span className="ms-2 num text-xs text-muted">{toPersianDigits(rating)} از ۵</span>
          </div>
        </fieldset>
        <div className="field">
          <label htmlFor="review-title">عنوان دیدگاه (اختیاری)</label>
          <input id="review-title" name="title" className="input" defaultValue={initial?.title ?? ""} maxLength={120} />
        </div>
        <div className="field">
          <label htmlFor="review-body">متن دیدگاه</label>
          <textarea id="review-body" name="body" className="textarea" required minLength={10} maxLength={1200} defaultValue={initial?.body ?? ""} placeholder="از تجربهٔ استفاده، بافت، رایحه یا نتیجه‌ای که دیدید بنویسید." />
        </div>
        <FormStatus state={state} />
        <button type="submit" disabled={pending} className="btn btn-primary justify-self-start">
          {pending ? "در حال ارسال" : initial ? "ذخیرهٔ ویرایش" : "ارسال دیدگاه"}
        </button>
        <p className="text-xs text-muted">دیدگاه‌ها پیش از انتشار بازبینی می‌شوند. دیدگاه‌های نمایشی با برچسب مشخص شده‌اند.</p>
      </form>
    </div>
  );
}
