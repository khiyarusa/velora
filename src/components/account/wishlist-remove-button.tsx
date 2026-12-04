"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { HeartOff } from "lucide-react";
import { toggleWishlistAction } from "@/server/actions/account";

export function WishlistRemoveButton({ productId }: { productId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          const result = await toggleWishlistAction(productId);
          if (result?.ok) router.refresh();
        });
      }}
      className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-danger disabled:opacity-50"
    >
      <HeartOff className="h-3.5 w-3.5" strokeWidth={1.5} />
      {pending ? "در حال حذف" : "حذف از علاقه‌مندی‌ها"}
    </button>
  );
}
