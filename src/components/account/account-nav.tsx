"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const links = [
  { href: "/account", label: "نمای کلی" },
  { href: "/account/orders", label: "سفارش‌ها" },
  { href: "/account/wishlist", label: "علاقه‌مندی‌ها" },
  { href: "/account/addresses", label: "نشانی‌ها" },
  { href: "/account/reviews", label: "دیدگاه‌ها" },
  { href: "/account/profile", label: "پروفایل و امنیت" },
];

export function AccountNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="حساب کاربری" className="no-scrollbar flex gap-1 overflow-x-auto border-b border-rule lg:flex-col lg:border-b-0 lg:border-s lg:border-rule lg:ps-5">
      {links.map((link) => {
        const active = link.href === "/account" ? pathname === "/account" : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative whitespace-nowrap px-3 py-3 text-sm transition-colors hover:text-accent lg:px-0 lg:py-2",
              active ? "text-ink" : "text-ink-2",
            )}
          >
            {link.label}
            {active ? <span className="absolute inset-x-3 bottom-0 h-px bg-ink lg:inset-y-2 lg:start-0 lg:end-auto lg:h-auto lg:w-px" /> : null}
          </Link>
        );
      })}
    </nav>
  );
}
