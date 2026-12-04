import Link from "next/link";
import { ArrowUpLeft, LogOut } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { adminPath } from "@/lib/admin-path";
import { Wordmark } from "@/components/brand/wordmark";
import { AdminNav, MobileAdminNav } from "@/components/admin/admin-nav";
import { AdminBreadcrumb, AdminQuickSearch } from "@/components/admin/admin-shell-client";
import { ToastProvider } from "@/components/ui/toast";
import { logoutAction } from "@/server/actions/auth";

export const dynamic = "force-dynamic";

export default async function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const basePath = adminPath("");

  return (
    <ToastProvider>
      <div className="admin-shell min-h-[100svh] lg:grid lg:grid-cols-[260px_1fr]">
        <aside className="admin-sidebar sticky top-0 hidden h-[100svh] flex-col overflow-y-auto p-5 lg:flex">
          <Link href={basePath} className="block px-2">
            <Wordmark size="sm" />
          </Link>
          <p className="mt-5 px-3 text-[11px] text-muted">مرکز مدیریت آذین</p>
          <div className="mt-7 flex-1">
            <AdminNav basePath={basePath} />
          </div>
          <div className="mt-8 border-t border-rule pt-4">
            <p className="px-3 text-xs text-ink">{user.name}</p>
            <p className="px-3 text-[11px] text-muted">{user.email}</p>
            <div className="mt-3 flex flex-col gap-1">
              <Link href="/" className="flex items-center gap-2 rounded-full px-3 py-2 text-xs text-ink-2 hover:bg-accent-soft hover:text-accent"><ArrowUpLeft className="h-3.5 w-3.5" /> بازگشت به فروشگاه</Link>
              <form action={logoutAction}>
                <button type="submit" className="flex w-full items-center gap-2 rounded-full px-3 py-2 text-xs text-ink-2 hover:bg-accent-soft hover:text-accent"><LogOut className="h-3.5 w-3.5" /> خروج</button>
              </form>
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          <header className="admin-head sticky top-0 z-[200] flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-4">
              <div className="lg:hidden">
                <MobileAdminNav><AdminNav basePath={basePath} /></MobileAdminNav>
              </div>
              <AdminBreadcrumb basePath={basePath} />
            </div>
            <div className="flex items-center gap-2">
              <AdminQuickSearch basePath={basePath} />
              <Link href={`${basePath}/inventory`} className="hidden text-[11px] text-muted hover:text-ink sm:block">انبار</Link>
              <span className="badge">دادهٔ نمایشی</span>
              <Link href="/" className="text-[11px] text-muted hover:text-ink">فروشگاه</Link>
            </div>
          </header>
          <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
        </div>
      </div>
    </ToastProvider>
  );
}
