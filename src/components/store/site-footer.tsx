import Link from "next/link";
import { Instagram, Send, PackageCheck, RotateCcw, ShieldCheck, Sparkles } from "lucide-react";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { PHOTO_CREDITS } from "@/lib/constants";
import { formatToman } from "@/lib/text";
import { Wordmark } from "@/components/brand/wordmark";

export async function SiteFooter() {
  const [settings, categories, collections] = await Promise.all([
    getSettings(),
    db.category.findMany({ where: { isActive: true, parentId: null }, orderBy: { sortOrder: "asc" }, select: { name: true, slug: true } }),
    db.collection.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { title: true, slug: true }, take: 6 }),
  ]);

  return (
    <footer className="border-t border-rule bg-paper-2">
      <div className="border-b border-rule">
        <div className="container grid gap-4 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: PackageCheck, title: "ارسال رایگان", text: `برای سفارش‌های بالای ${formatToman(Number(settings["shipping.freeThreshold"]))}` },
            { icon: RotateCcw, title: "بازگشت آسان", text: `تا ${settings["returns.days"] ?? "۷"} روز برای محصول بازنشده` },
            { icon: ShieldCheck, title: "پرداخت امن", text: "پرداخت این نسخه شبیه‌سازی‌شده است" },
            { icon: Sparkles, title: "انتخاب ساده", text: "روتین کوتاه، مواد خوانا" },
          ].map((item) => (
            <div key={item.title} className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                <item.icon className="h-4 w-4" strokeWidth={1.6} aria-hidden />
              </span>
              <div>
                <p className="text-sm">{item.title}</p>
                <p className="mt-0.5 text-[11px] leading-6 text-muted">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="container">
        <div className="grid gap-12 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20 lg:py-20">
          <div>
            <Wordmark size="lg" showTagline />
            <p className="mt-8 max-w-md text-sm leading-7 text-ink-2">
              آذین محصول را کم و روشن می‌سازد: فرمول‌های شفاف، بسته‌بندی ساده و روتینی که می‌شود هر روز تکرارش کرد.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            <div>
              <p className="label">خرید</p>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li><Link href="/shop" className="whitespace-nowrap hover:text-accent">همهٔ محصولات</Link></li>
                {categories.map((category) => (
                  <li key={category.slug}><Link href={`/category/${category.slug}`} className="whitespace-nowrap hover:text-accent">{category.name}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <p className="label">کالکسیون‌ها</p>
              <ul className="mt-4 space-y-2.5 text-sm">
                {collections.map((collection) => (
                  <li key={collection.slug}><Link href={`/collections/${collection.slug}`} className="whitespace-nowrap hover:text-accent">{collection.title}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <p className="label">آذین</p>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li><Link href="/about" className="whitespace-nowrap hover:text-accent">دربارهٔ ما</Link></li>
                <li><Link href="/journal" className="whitespace-nowrap hover:text-accent">ژورنال</Link></li>
                <li><Link href="/pages/contact" className="whitespace-nowrap hover:text-accent">تماس</Link></li>
                <li><Link href="/pages/faq" className="whitespace-nowrap hover:text-accent">پرسش‌های متداول</Link></li>
                <li><Link href="/pages/shipping" className="whitespace-nowrap hover:text-accent">ارسال و تحویل</Link></li>
                <li><Link href="/pages/returns" className="whitespace-nowrap hover:text-accent">بازگشت کالا</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="grid gap-6 border-t border-rule py-8 text-xs text-muted lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="space-y-2">
            <p>
              ساختهٔ امین. ارتباط در{" "}
              <a href="https://t.me/Mozrd" className="link-quiet" target="_blank" rel="noreferrer">تلگرام @Mozrd</a>.
            </p>
            <p>
              تصاویر گیاهی:{" "}
              {PHOTO_CREDITS.map((credit, index) => (
                <span key={credit.href}>
                  {index > 0 ? "، " : ""}
                  <a href={credit.href} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-ink">
                    {credit.title}، {credit.author} ({credit.license})
                  </a>
                </span>
              ))}
            </p>
            <p>این وب‌سایت یک نسخهٔ نمایشی است؛ محصولات، قیمت‌ها و سفارش‌ها واقعی نیستند و پرداخت شبیه‌سازی می‌شود.</p>
          </div>
          <div className="flex items-center gap-2">
            {settings["store.instagram"] ? (
              <a href={settings["store.instagram"]} target="_blank" rel="noreferrer" className="icon-btn" aria-label="اینستاگرام آذین"><Instagram className="h-4 w-4" strokeWidth={1.5} /></a>
            ) : null}
            <a href={settings["store.telegram"] || "https://t.me/Mozrd"} target="_blank" rel="noreferrer" className="icon-btn" aria-label="تلگرام آذین"><Send className="h-4 w-4" strokeWidth={1.5} /></a>
            <span className="ms-2">© ۱۴۰۵ آذین</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
