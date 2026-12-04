import { SiteHeader } from "@/components/store/site-header";
import { SiteFooter } from "@/components/store/site-footer";
import { ToastProvider } from "@/components/ui/toast";
import { StorePageTransition } from "@/components/store/page-transition";

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:right-4 focus:top-4 focus:z-[600] focus:bg-paper focus:px-4 focus:py-2">
        رفتن به محتوای اصلی
      </a>
      <SiteHeader />
      <StorePageTransition />
      <main id="main">{children}</main>
      <SiteFooter />
    </ToastProvider>
  );
}
