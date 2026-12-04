"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Plus } from "lucide-react";
import { addToCartAction } from "@/server/actions/cart";
import { toggleWishlistAction } from "@/server/actions/account";
import { useToast } from "@/components/ui/toast";

export function QuickAdd({
  productId,
  variantId,
  productSlug,
  multipleVariants,
  inStock,
}: {
  productId: string;
  variantId: string | null;
  productSlug: string;
  multipleVariants: boolean;
  inStock: boolean;
}) {
  const router = useRouter();
  const { show } = useToast();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (!inStock) {
    return <span className="text-xs text-muted">ناموجود</span>;
  }

  if (multipleVariants || !variantId) {
    return (
      <Link href={`/product/${productSlug}`} className="text-xs text-ink underline underline-offset-4 hover:text-accent">
        انتخاب گزینه‌ها
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          startTransition(async () => {
            const result = await addToCartAction({ productId, variantId, quantity: 1 });
            setMessage(result?.ok ? "افزوده شد" : result?.error ?? "خطا");
            if (result?.ok) {
              setDone(true);
              show("به سبد خرید اضافه شد.", "success");
              router.refresh();
              window.setTimeout(() => setDone(false), 1800);
            } else {
              show(result?.error ?? "افزودن به سبد ممکن نشد.", "error");
            }
          });
        }}
        className="inline-flex min-h-11 items-center gap-1.5 px-1 text-xs text-ink underline underline-offset-4 transition-colors hover:text-accent disabled:opacity-50"
      >
        {done ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
        {pending ? "در حال افزودن" : done ? "در سبد" : "افزودن"}
      </button>
      <span aria-live="polite" className="sr-only">{message ?? ""}</span>
    </div>
  );
}

export function WishlistButton({
  productId,
  initialActive,
  variant = "full",
}: {
  productId: string;
  initialActive: boolean;
  variant?: "full" | "icon";
}) {
  const router = useRouter();
  const [active, setActive] = useState(initialActive);
  const [pending, startTransition] = useTransition();

  const toggle = () => {
    startTransition(async () => {
      const result = await toggleWishlistAction(productId);
      if (result?.ok) {
        setActive((value) => !value);
        router.refresh();
      }
    });
  };

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-label={active ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}
        aria-pressed={active}
        className="icon-btn border border-rule bg-paper"
      >
        <HeartIcon filled={active} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={active}
      className="btn w-full"
    >
      <HeartIcon filled={active} />
      {active ? "در علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}
    </button>
  );
}

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
