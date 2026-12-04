"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";

const labels: Record<string, string> = {
  admin: "مدیریت",
  products: "محصولات",
  categories: "دسته‌بندی‌ها",
  brands: "برندها",
  collections: "کالکسیون‌ها",
  labels: "برچسب‌ها",
  inventory: "انبار و موجودی",
  orders: "سفارش‌ها",
  customers: "مشتریان",
  promotions: "کمپین‌ها",
  coupons: "تخفیف‌ها",
  reviews: "دیدگاه‌ها",
  content: "محتوا",
  settings: "تنظیمات",
  audit: "گزارش رویدادها",
  new: "جدید",
};

export function AdminBreadcrumb() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);
  return (
    <nav aria-label="مسیر مدیریت" className="hidden items-center gap-1 text-[11px] text-muted lg:flex">
      {segments.map((segment, index) => (
        <span key={`${segment}-${index}`} className="flex items-center gap-1">
          {index > 0 ? <span aria-hidden>/</span> : null}
          <span className={index === segments.length - 1 ? "text-ink" : undefined}>{labels[segment] ?? segment}</span>
        </span>
      ))}
    </nav>
  );
}

export function AdminQuickSearch() {
  const [query, setQuery] = useState("");
  const router = useRouter();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (query.trim()) router.push(`/admin/products?q=${encodeURIComponent(query.trim())}`);
      }}
      className="hidden w-56 items-center gap-2 border border-rule bg-paper-2 px-2 lg:flex"
    >
      <Search className="h-3.5 w-3.5 text-muted" aria-hidden />
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="جست‌وجوی سریع محصول"
        className="h-8 w-full border-0 bg-transparent text-xs outline-none placeholder:text-muted"
        aria-label="جست‌وجوی سریع محصول"
      />
    </form>
  );
}
