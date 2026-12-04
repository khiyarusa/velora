import Link from "next/link";
import { Heart, ShoppingBag, User, ChevronDown, Package, LogOut, Sparkles } from "lucide-react";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getCartCount } from "@/lib/cart";
import { getSettings } from "@/lib/settings";
import { toPersianDigits } from "@/lib/text";
import { Wordmark } from "@/components/brand/wordmark";
import { MobileMenu, SearchDialog } from "@/components/store/header-client";
import { logoutAction } from "@/server/actions/auth";

export async function SiteHeader() {
  const [user, cartCount, settings, categories, collections] = await Promise.all([
    getSessionUser(),
    getCartCount(),
    getSettings(),
    db.category.findMany({ where: { isActive: true, parentId: null }, orderBy: { sortOrder: "asc" }, select: { name: true, slug: true } }),
    db.collection.findMany({
      where: { isActive: true, kind: { in: ["CONCERN", "ROUTINE"] } },
      orderBy: { sortOrder: "asc" },
      select: { title: true, slug: true },
      take: 8,
    }),
  ]);

  return (
    <header className="relative z-[300] border-b border-rule/80 bg-paper">
      <div className="bg-blush text-ink">
        <div className="container flex h-9 items-center justify-center gap-3 text-center text-[11px] sm:text-xs">
          <Sparkles className="hidden h-3.5 w-3.5 opacity-80 sm:block" aria-hidden />
          <span>{settings["store.announcement"]}</span>
          <Link href="/pages/shipping" className="hidden text-ink/70 underline underline-offset-4 hover:text-ink sm:inline">شرایط ارسال</Link>
        </div>
      </div>

      <div className="container flex h-[72px] items-center justify-between gap-4 sm:h-[80px]">
        <div className="flex items-center gap-2 lg:hidden">
          <MobileMenu
            categories={categories}
            collections={collections}
            user={user ? { name: user.name, email: user.email } : null}
            cartCount={cartCount}
            logoutAction={logoutAction}
          />
        </div>

        <div className="flex flex-1 items-center lg:flex-none">
          <Link href="/" aria-label="آذین، صفحهٔ اصلی" className="transition-opacity hover:opacity-85">
            <Wordmark size="sm" className="lg:hidden" />
            <Wordmark size="md" className="hidden lg:inline-flex" />
          </Link>
        </div>

        <nav aria-label="ناوبری اصلی" className="hidden items-center gap-1 lg:flex">
          <div className="group relative">
            <details className="group">
              <summary className="flex h-10 items-center gap-1.5 rounded-full px-4 text-sm text-ink transition-colors hover:bg-accent-soft hover:text-accent">
                فروشگاه
                <ChevronDown className="h-3.5 w-3.5 transition-transform duration-200 group-open:rotate-180" aria-hidden />
              </summary>
              <div className="mega-panel absolute start-0 top-[calc(100%+12px)] w-[min(880px,calc(100vw-4rem))] overflow-hidden border border-rule bg-paper">
                <div className="grid grid-cols-[1fr_1fr_1.15fr] gap-8 p-7">
                  <div>
                    <p className="label">دسته‌بندی‌ها</p>
                    <ul className="mt-3 space-y-1">
                      {categories.map((category) => (
                        <li key={category.slug}>
                          <Link href={`/category/${category.slug}`} className="block rounded-lg px-2 py-1.5 text-sm hover:bg-accent-soft hover:text-accent">{category.name}</Link>
                        </li>
                      ))}
                      <li>
                        <Link href="/shop" className="mt-2 block rounded-lg px-2 py-1.5 text-sm text-accent hover:bg-accent-soft">همهٔ محصولات</Link>
                      </li>
                    </ul>
                  </div>
                  <div>
                    <p className="label">بر اساس نیاز</p>
                    <ul className="mt-3 space-y-1">
                      {collections.map((collection) => (
                        <li key={collection.slug}>
                          <Link href={`/collections/${collection.slug}`} className="block rounded-lg px-2 py-1.5 text-sm hover:bg-accent-soft hover:text-accent">{collection.title}</Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link href="/collections/brightening" className="group/media relative block overflow-hidden rounded-xl bg-blush">
                    <img
                      src="/images/editorial/campaign-glow.jpg"
                      alt="محصولات آذین در نور صورتی، تصویر کالکسیون درخشش"
                      className="h-56 w-full object-cover"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-ink px-4 py-4 text-sm text-paper">
                      کالکسیون درخشش
                      <span className="mt-0.5 block text-xs text-paper/75">برای پوستی که نور را نگه می‌دارد</span>
                    </span>
                  </Link>
                </div>
              </div>
            </details>
          </div>
          <Link href="/collections" className="flex h-10 items-center rounded-full px-4 text-sm transition-colors hover:bg-accent-soft hover:text-accent">کالکسیون‌ها</Link>
          <Link href="/journal" className="flex h-10 items-center rounded-full px-4 text-sm transition-colors hover:bg-accent-soft hover:text-accent">ژورنال</Link>
          <Link href="/about" className="flex h-10 items-center rounded-full px-4 text-sm transition-colors hover:bg-accent-soft hover:text-accent">دربارهٔ آذین</Link>
        </nav>

        <div className="flex flex-1 items-center justify-end gap-0.5">
          <SearchDialog compact />
          <details className="relative hidden lg:block">
            <summary className="icon-btn" aria-label="حساب کاربری">
              <User className="h-5 w-5" strokeWidth={1.5} />
            </summary>
            <div className="absolute end-0 top-[calc(100%+10px)] w-64 rounded-2xl border border-rule bg-paper p-3 shadow-[var(--shadow-panel)]">
              {user ? (
                <>
                  <div className="rounded-xl bg-paper-2 px-3 py-3">
                    <p className="text-sm font-medium">{user.name}</p>
                    <p className="mt-0.5 truncate text-xs text-muted">{user.email}</p>
                  </div>
                  <div className="mt-2 space-y-0.5">
                    <Link href="/account" className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-accent-soft hover:text-accent"><User className="h-4 w-4" strokeWidth={1.5} /> حساب من</Link>
                    <Link href="/account/orders" className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-accent-soft hover:text-accent"><Package className="h-4 w-4" strokeWidth={1.5} /> سفارش‌ها</Link>
                    <Link href="/account/wishlist" className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-accent-soft hover:text-accent"><Heart className="h-4 w-4" strokeWidth={1.5} /> علاقه‌مندی‌ها</Link>
                  </div>
                  <form action={logoutAction} className="mt-2 border-t border-rule pt-2">
                    <button type="submit" className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm text-muted hover:bg-accent-soft hover:text-danger"><LogOut className="h-4 w-4" strokeWidth={1.5} /> خروج</button>
                  </form>
                </>
              ) : (
                <div className="grid gap-2 p-1">
                  <Link href="/auth/login" className="btn btn-sm">ورود به حساب</Link>
                  <Link href="/auth/register" className="btn btn-sm btn-primary">ساخت حساب</Link>
                </div>
              )}
            </div>
          </details>
          <Link href="/account/wishlist" className="icon-btn hidden sm:inline-flex" aria-label="علاقه‌مندی‌ها">
            <Heart className="h-5 w-5" strokeWidth={1.5} />
          </Link>
          <Link href="/cart" className="icon-btn relative" aria-label={`سبد خرید، ${cartCount} کالا`}>
            <ShoppingBag className="h-5 w-5" strokeWidth={1.5} />
            {cartCount > 0 ? (
              <span key={cartCount} className="cart-pop num absolute -end-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[11px] leading-none text-accent-ink">
                {toPersianDigits(cartCount)}
              </span>
            ) : null}
          </Link>
        </div>
      </div>
    </header>
  );
}
