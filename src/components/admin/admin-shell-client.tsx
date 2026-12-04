"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";

const labels: Record<string, string> = {
  orders: "سفارش‌ها",
  customers: "مشتریان",
  promotions: "کمپین‌ها",
  coupons: "تخفیف‌ها",
  products: "محصولات",
  inventory: "انبار و موجودی",
  categories: "دسته‌بندی‌ها",
  brands: "برندها",
  collections: "کالکسیون‌ها",
  labels: "برچسب‌ها",
  reviews: "دیدگاه‌ها",
  content: "محتوا",
  settings: "تنظیمات",
  audit: "گزارش رویدادها",
  new: "جدید",
};

export function AdminBreadcrumb({ basePath }: { basePath: string }) {
  const pathname = usePathname();
  const relative = pathname.startsWith(basePath) ? pathname.slice(basePath.length) : pathname;
  const segments = relative.split("/").filter(Boolean);
  return (
    <nav aria-label="مسیر مدیریت" className="hidden items-center gap-1 text-[11px] text-muted lg:flex">
      <span className="text-ink">مدیریت</span>
      {segments.map((segment, index) => (
        <span key={`${segment}-${index}`} className="flex items-center gap-1">
          <span aria-hidden>/</span>
          <span className={index === segments.length - 1 ? "text-ink" : undefined}>{labels[segment] ?? segment}</span>
        </span>
      ))}
    </nav>
  );
}

export function AdminQuickSearch({ basePath }: { basePath: string }) {
  const [query, setQuery] = useState("");
  const router = useRouter();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (query.trim()) router.push(`${basePath}/products?q=${encodeURIComponent(query.trim())}`);
      }}
      className="hidden w-56 items-center gap-2 rounded-full panel px-3 lg:flex"
    >
      <Search className="h-3.5 w-3.5 text-muted" aria-hidden />
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="جست‌وجوی سریع محصول"
        className="h-9 w-full border-0 bg-transparent text-xs outline-none placeholder:text-muted"
        aria-label="جست‌وجوی سریع محصول"
      />
    </form>
  );
}
