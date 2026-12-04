"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Menu, Search, X, LogOut, User, Heart, ShoppingBag, ChevronDown } from "lucide-react";
import { Wordmark } from "@/components/brand/wordmark";
import { toPersianDigits } from "@/lib/text";
import { cn } from "@/lib/utils";

type NavCategory = { name: string; slug: string };
type NavCollection = { title: string; slug: string };
type NavUser = { name: string; email: string } | null;

export function MobileMenu({
  categories,
  collections,
  user,
  cartCount,
  logoutAction,
}: {
  categories: NavCategory[];
  collections: NavCollection[];
  user: NavUser;
  cartCount: number;
  logoutAction: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="icon-btn lg:hidden"
        aria-label="باز کردن منو"
        aria-expanded={open}
      >
        <Menu className="h-5 w-5" strokeWidth={1.5} />
      </button>

      {open ? (
        <div className="overlay-enter fixed inset-0 z-[400] lg:hidden" role="dialog" aria-modal="true" aria-label="منوی اصلی">
          <button className="absolute inset-0 bg-ink/35" aria-label="بستن منو" onClick={() => setOpen(false)} />
          <div ref={panelRef} className="drawer-enter absolute inset-y-0 right-0 flex w-[min(92vw,420px)] flex-col bg-paper shadow-2xl">
            <div className="flex items-center justify-between border-b border-rule px-5 py-4">
              <Wordmark size="sm" />
              <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label="بستن منو">
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 pb-8">
              <form action="/shop" method="get" className="mt-5 flex items-center gap-2 border border-rule bg-card px-3">
                <Search className="h-4 w-4 text-muted" aria-hidden />
                <input
                  name="q"
                  type="search"
                  placeholder="جست‌وجو در محصولات"
                  className="h-11 w-full border-0 bg-transparent text-sm outline-none placeholder:text-muted"
                  aria-label="جست‌وجوی محصولات"
                />
              </form>

              <nav aria-label="منوی موبایل" className="mt-7">
                <Link href="/shop" onClick={() => setOpen(false)} className="flex items-center justify-between border-b border-rule py-4 text-base">
                  همهٔ محصولات
                  <span className="text-xs text-muted">فروشگاه</span>
                </Link>
                <MobileGroup title="دسته‌بندی‌ها" items={categories.map((c) => ({ label: c.name, href: `/category/${c.slug}` }))} onNavigate={() => setOpen(false)} />
                <MobileGroup title="کالکسیون‌ها" items={collections.map((c) => ({ label: c.title, href: `/collections/${c.slug}` }))} onNavigate={() => setOpen(false)} />
                <Link href="/journal" onClick={() => setOpen(false)} className="block border-b border-rule py-4 text-base">ژورنال</Link>
                <Link href="/about" onClick={() => setOpen(false)} className="block border-b border-rule py-4 text-base">دربارهٔ ولورا</Link>
              </nav>

              <div className="mt-7 grid grid-cols-2 gap-3">
                <Link href="/account/wishlist" onClick={() => setOpen(false)} className="flex items-center gap-2 border border-rule px-4 py-3 text-sm">
                  <Heart className="h-4 w-4" strokeWidth={1.5} /> علاقه‌مندی‌ها
                </Link>
                <Link href="/cart" onClick={() => setOpen(false)} className="flex items-center justify-between border border-rule px-4 py-3 text-sm">
                  <span className="flex items-center gap-2"><ShoppingBag className="h-4 w-4" strokeWidth={1.5} /> سبد</span>
                  <span className="num text-xs">{toPersianDigits(cartCount)}</span>
                </Link>
              </div>

              <div className="mt-6 border-t border-rule pt-5">
                {user ? (
                  <>
                    <Link href="/account" onClick={() => setOpen(false)} className="flex items-center gap-2 text-sm">
                      <User className="h-4 w-4" strokeWidth={1.5} /> {user.name}
                    </Link>
                    <form action={logoutAction} className="mt-4">
                      <button type="submit" className="flex items-center gap-2 text-sm text-muted hover:text-danger">
                        <LogOut className="h-4 w-4" strokeWidth={1.5} /> خروج از حساب
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <Link href="/auth/login" onClick={() => setOpen(false)} className="btn btn-sm">ورود</Link>
                    <Link href="/auth/register" onClick={() => setOpen(false)} className="btn btn-sm btn-primary">ثبت‌نام</Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function MobileGroup({
  title,
  items,
  onNavigate,
}: {
  title: string;
  items: Array<{ label: string; href: string }>;
  onNavigate: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-rule">
      <button type="button" onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between py-4 text-base" aria-expanded={open}>
        {title}
        <ChevronDown className={cn("h-4 w-4 text-muted transition-transform duration-200", open && "rotate-180")} />
      </button>
      {open ? (
        <ul className="pb-4">
          {items.map((item) => (
            <li key={item.href}>
              <Link href={item.href} onClick={onNavigate} className="block py-2 ps-2 text-sm text-ink-2 hover:text-accent">{item.label}</Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function SearchDialog({ compact = false }: { compact?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={cn(compact ? "icon-btn" : "btn btn-sm")} aria-label="جست‌وجو">
        <Search className="h-5 w-5" strokeWidth={1.5} />
        {!compact ? <span>جست‌وجو</span> : null}
      </button>
      <dialog
        ref={ref}
        onClose={() => setOpen(false)}
        className="search-dialog fixed inset-x-0 top-0 z-[500] m-0 w-full max-w-none border-0 bg-transparent p-0 backdrop:bg-ink/40"
      >
        <div className="page-enter mx-auto w-[min(760px,calc(100vw-2rem))] border border-rule bg-paper p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <p className="font-display text-2xl">چه چیزی پیدا کنیم؟</p>
            <button type="button" onClick={() => setOpen(false)} className="icon-btn" aria-label="بستن جست‌وجو">
              <X className="h-5 w-5" strokeWidth={1.5} />
            </button>
          </div>
          <form action="/shop" method="get" className="mt-6 flex items-center gap-3 border-b border-ink pb-2">
            <Search className="h-5 w-5 text-muted" aria-hidden />
            <input
              name="q"
              type="search"
              autoFocus
              placeholder="نام محصول، مادهٔ مؤثر یا نیاز پوست"
              className="h-12 w-full border-0 bg-transparent text-lg outline-none placeholder:text-muted/70"
              aria-label="عبارت جست‌وجو"
            />
            <button type="submit" className="btn btn-sm btn-primary shrink-0">جست‌وجو</button>
          </form>
          <p className="mt-5 text-xs text-muted">مثلاً: سرم ویتامین C، پوست خشک، ضدآفتاب مینرال</p>
        </div>
      </dialog>
    </>
  );
}
