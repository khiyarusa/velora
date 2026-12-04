import Link from "next/link";
import { ArrowUpLeft, LogOut } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { Wordmark } from "@/components/brand/wordmark";
import { AdminNav, MobileAdminNav } from "@/components/admin/admin-nav";
import { AdminBreadcrumb, AdminQuickSearch } from "@/components/admin/admin-shell-client";
import { ToastProvider } from "@/components/ui/toast";
import { logoutAction } from "@/server/actions/auth";

export const dynamic = "force-dynamic";

export default async function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();

  return (
    <ToastProvider>
    <div className="min-h-[100svh] bg-paper lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="admin-sidebar sticky top-0 hidden h-[100svh] flex-col overflow-y-auto p-5 lg:flex">
        <Link href="/admin" className="block px-2 text-paper"><Wordmark size="sm" className="[&_.text-ink]:text-paper" /></Link>
        <div className="mt-8 flex-1">
          <AdminNav />
        </div>
        <div className="mt-8 border-t border-paper/15 pt-4">
          <p className="px-3 text-xs text-paper/70">{user.name}</p>
          <p className="px-3 text-[10px] text-paper/40">{user.email}</p>
          <div className="mt-3 flex flex-col gap-1">
            <Link href="/" className="flex items-center gap-2 px-3 py-2 text-xs"><ArrowUpLeft className="h-3.5 w-3.5" /> بازگشت به فروشگاه</Link>
            <form action={logoutAction}>
              <button type="submit" className="flex w-full items-center gap-2 px-3 py-2 text-xs"><LogOut className="h-3.5 w-3.5" /> خروج</button>
            </form>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="admin-head sticky top-0 z-[200] flex flex-wrap items-center justify-between gap-3 bg-paper/95 px-4 py-3 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <div className="lg:hidden">
              <MobileAdminNav><AdminNav /></MobileAdminNav>
            </div>
            <AdminBreadcrumb />
          </div>
          <div className="flex items-center gap-2">
            <AdminQuickSearch />
            <Link href="/admin/inventory" className="hidden text-[11px] text-muted hover:text-ink sm:block">انبار</Link>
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
