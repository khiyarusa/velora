"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export function SortSelect({ initial, basePath, search }: { initial: string; basePath: string; search: string }) {
  const [value, setValue] = useState(initial);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <label className={`flex items-center gap-2 text-xs text-muted ${pending ? "opacity-60" : ""}`}>
      <span className="whitespace-nowrap">مرتب‌سازی</span>
      <select
        value={value}
        onChange={(event) => {
          const next = event.target.value;
          setValue(next);
          startTransition(() => {
            const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
            if (next === "newest") params.delete("sort");
            else params.set("sort", next);
            params.delete("page");
            router.push(`${basePath}${params.toString() ? `?${params.toString()}` : ""}`);
          });
        }}
        className="select h-9 min-h-9 w-40 py-0 text-xs"
        aria-label="مرتب‌سازی محصولات"
      >
        <option value="newest">تازه‌ترین</option>
        <option value="popular">محبوب‌ترین</option>
        <option value="rating">بالاترین امتیاز</option>
        <option value="price-asc">ارزان‌ترین</option>
        <option value="price-desc">گران‌ترین</option>
      </select>
    </label>
  );
}
