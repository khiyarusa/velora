import Link from "next/link";
import { Instagram, Send } from "lucide-react";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { PHOTO_CREDITS } from "@/lib/constants";
import { Wordmark } from "@/components/brand/wordmark";

export async function SiteFooter() {
  const [settings, categories, collections] = await Promise.all([
    getSettings(),
    db.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { name: true, slug: true } }),
    db.collection.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { title: true, slug: true }, take: 6 }),
  ]);

  return (
    <footer className="border-t border-rule bg-paper-2">
      <div className="container">
        <div className="grid gap-12 py-16 lg:grid-cols-[1.2fr_0.8fr] lg:gap-20 lg:py-20">
          <div>
            <Wordmark size="lg" showTagline />
            <p className="mt-8 max-w-md text-sm leading-7 text-ink-2">
              ولورا محصول را کم و دقیق می‌سازد: فرمول‌های شفاف، بسته‌بندی ساده و روتینی که می‌شود هر روز تکرارش کرد.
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
              <p className="label">ولورا</p>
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
            <p>این وب‌سایت یک پروژهٔ نمایشی است؛ محصولات، قیمت‌ها و سفارش‌ها واقعی نیستند و پرداخت شبیه‌سازی می‌شود.</p>
          </div>
          <div className="flex items-center gap-2">
            {settings["store.instagram"] ? (
              <a href={settings["store.instagram"]} target="_blank" rel="noreferrer" className="icon-btn" aria-label="اینستاگرام ولورا"><Instagram className="h-4 w-4" strokeWidth={1.5} /></a>
            ) : null}
            <a href={settings["store.telegram"] || "https://t.me/Mozrd"} target="_blank" rel="noreferrer" className="icon-btn" aria-label="تلگرام ولورا"><Send className="h-4 w-4" strokeWidth={1.5} /></a>
            <span className="ms-2">© ۱۴۰۵ VELORA</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
