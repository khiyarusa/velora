"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Boxes, FolderTree, Gift, LayoutDashboard, MessageSquare, Package, Settings, ShoppingCart, Tags, Users, FileText, ScrollText, Warehouse, BadgePercent } from "lucide-react";
import { cn } from "@/lib/utils";

const groups = [
  {
    label: "فروش",
    links: [
      { path: "", label: "نمای کلی", icon: LayoutDashboard, exact: true },
      { path: "/orders", label: "سفارش‌ها", icon: ShoppingCart },
      { path: "/customers", label: "مشتریان", icon: Users },
      { path: "/promotions", label: "کمپین و تخفیف", icon: BadgePercent },
    ],
  },
  {
    label: "کاتالوگ",
    links: [
      { path: "/products", label: "محصولات", icon: Package },
      { path: "/inventory", label: "انبار و موجودی", icon: Warehouse },
      { path: "/categories", label: "دسته‌بندی‌ها", icon: FolderTree },
      { path: "/brands", label: "برندها", icon: Tags },
      { path: "/collections", label: "کالکسیون‌ها", icon: Boxes },
      { path: "/labels", label: "برچسب‌ها", icon: Gift },
    ],
  },
  {
    label: "محتوا و سیستم",
    links: [
      { path: "/reviews", label: "دیدگاه‌ها", icon: MessageSquare },
      { path: "/content", label: "محتوا", icon: FileText },
      { path: "/settings", label: "تنظیمات", icon: Settings },
      { path: "/audit", label: "گزارش رویدادها", icon: ScrollText },
    ],
  },
];

export function AdminNav({ basePath, onNavigate }: { basePath: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  const relative = pathname.startsWith(basePath) ? pathname.slice(basePath.length) || "" : pathname;
  return (
    <nav aria-label="پنل مدیریت" className="space-y-6">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="px-3 text-[11px] text-muted/80">{group.label}</p>
          <ul className="mt-2 space-y-0.5">
            {group.links.map((link) => {
              const active = link.exact ? relative === link.path : relative === link.path || relative.startsWith(`${link.path}/`);
              return (
                <li key={link.path}>
                  <Link
                    href={`${basePath}${link.path}`}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn("flex items-center gap-2.5 rounded-full px-3 py-2 text-sm transition-colors", active && "font-medium")}
                  >
                    <link.icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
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
      <summary className="flex items-center gap-2 panel px-3 py-2 text-sm">
        <BarChart3 className="h-4 w-4" /> منوی مدیریت
      </summary>
      <div className="mt-2 panel p-3">{children}</div>
    </details>
  );
}
