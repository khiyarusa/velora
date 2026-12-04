"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Boxes, FolderTree, Gift, LayoutDashboard, MessageSquare, Package, Settings, ShoppingCart, Tags, Users, FileText, ScrollText, Warehouse, BadgePercent } from "lucide-react";
import { cn } from "@/lib/utils";

const groups = [
  {
    label: "فروش",
    links: [
      { href: "/admin", label: "نمای کلی", icon: LayoutDashboard, exact: true },
      { href: "/admin/orders", label: "سفارش‌ها", icon: ShoppingCart },
      { href: "/admin/customers", label: "مشتریان", icon: Users },
      { href: "/admin/promotions", label: "کمپین و تخفیف", icon: BadgePercent },
    ],
  },
  {
    label: "کاتالوگ",
    links: [
      { href: "/admin/products", label: "محصولات", icon: Package },
      { href: "/admin/inventory", label: "انبار و موجودی", icon: Warehouse },
      { href: "/admin/categories", label: "دسته‌بندی‌ها", icon: FolderTree },
      { href: "/admin/brands", label: "برندها", icon: Tags },
      { href: "/admin/collections", label: "کالکسیون‌ها", icon: Boxes },
      { href: "/admin/labels", label: "برچسب‌ها", icon: Gift },
    ],
  },
  {
    label: "محتوا و سیستم",
    links: [
      { href: "/admin/reviews", label: "دیدگاه‌ها", icon: MessageSquare },
      { href: "/admin/content", label: "محتوا", icon: FileText },
      { href: "/admin/settings", label: "تنظیمات", icon: Settings },
      { href: "/admin/audit", label: "گزارش رویدادها", icon: ScrollText },
    ],
  },
];

export function AdminNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="پنل مدیریت" className="space-y-6">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="px-3 text-[11px] text-paper/45">{group.label}</p>
          <ul className="mt-2 space-y-0.5">
            {group.links.map((link) => {
              const active = link.exact ? pathname === link.href : pathname.startsWith(link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn("flex items-center gap-2.5 rounded-sm px-3 py-2 text-sm transition-colors", active && "font-medium")}
                  >
                    <link.icon className="h-4 w-4 shrink-0" strokeWidth={1.4} />
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function MobileAdminNav({ children }: { children: React.ReactNode }) {
  return (
    <details className="group">
      <summary className="flex items-center gap-2 border border-rule bg-card px-3 py-2 text-sm">
        <BarChart3 className="h-4 w-4" /> منوی مدیریت
      </summary>
      <div className="mt-2 border border-rule bg-card p-3">{children}</div>
    </details>
  );
}
