"use client";

import { useActionState, useMemo, useState } from "react";
import { ChevronDown, ImageIcon, Plus, Sparkles } from "lucide-react";
import { savePromotionAction, type AdminState } from "@/server/actions/admin";
import { PROMOTION_SCOPE_LABELS } from "@/lib/constants";
import { formatToman } from "@/lib/text";
import { FormStatus } from "@/components/ui/primitives";

type ProductOption = { id: string; name: string; categoryId: string };
type CategoryOption = { id: string; name: string };

export type PromotionFormValues = {
  id?: string;
  internalName: string;
  title: string;
  description: string;
  message: string;
  bannerImage: string;
  code: string;
  type: string;
  scope: string;
  automatic: boolean;
  priority: number;
  stackable: boolean;
  value: number;
  minSubtotal: number;
  maxDiscount: number | null;
  maxUses: number | null;
  perUserLimit: number | null;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  targetProductIds: string[];
  targetCategoryIds: string[];
  excludedProductIds: string[];
  excludedCategoryIds: string[];
};

function toInputDate(value: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function FormSection({
  id,
  step,
  title,
  description,
  children,
  open = true,
}: {
  id: string;
  step: string;
  title: string;
  description: string;
  children: React.ReactNode;
  open?: boolean;
}) {
  return (
    <details id={id} open={open} className="group panel overflow-hidden scroll-mt-28">
      <summary className="flex cursor-pointer items-start gap-3 p-5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-medium text-accent">{step}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-medium">{title}</span>
          <span className="mt-0.5 block text-[11px] leading-6 text-muted">{description}</span>
        </span>
        <ChevronDown className="mt-1 h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="border-t border-rule p-5">{children}</div>
    </details>
  );
}

export function PromotionForm({ initial, products, categories }: { initial: PromotionFormValues; products: ProductOption[]; categories: CategoryOption[] }) {
  const [state, formAction, pending] = useActionState<AdminState, FormData>(savePromotionAction, null);
  const [automatic, setAutomatic] = useState(initial.automatic);
  const [stackable, setStackable] = useState(initial.stackable);
  const [scope, setScope] = useState(initial.scope);
  const [type, setType] = useState(initial.type);
  const [title, setTitle] = useState(initial.title);
  const [message, setMessage] = useState(initial.message);
  const [code, setCode] = useState(initial.code);
  const [value, setValue] = useState(initial.value);
  const [minSubtotal, setMinSubtotal] = useState(initial.minSubtotal);
  const [targetProductIds, setTargetProductIds] = useState<string[]>(initial.targetProductIds);
  const [targetCategoryIds, setTargetCategoryIds] = useState<string[]>(initial.targetCategoryIds);
  const [excludedProductIds, setExcludedProductIds] = useState<string[]>(initial.excludedProductIds);
  const [excludedCategoryIds, setExcludedCategoryIds] = useState<string[]>(initial.excludedCategoryIds);
  const [productSearch, setProductSearch] = useState("");

  const filteredProducts = useMemo(
    () => products.filter((product) => product.name.includes(productSearch.trim())),
    [products, productSearch],
  );

  const toggle = (list: string[], id: string, setter: (next: string[]) => void) => {
    setter(list.includes(id) ? list.filter((item) => item !== id) : [...list, id]);
  };

  return (
    <form action={formAction} className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
      <input type="hidden" name="targetProductIds" value={JSON.stringify(targetProductIds)} />
      <input type="hidden" name="targetCategoryIds" value={JSON.stringify(targetCategoryIds)} />
      <input type="hidden" name="excludedProductIds" value={JSON.stringify(excludedProductIds)} />
      <input type="hidden" name="excludedCategoryIds" value={JSON.stringify(excludedCategoryIds)} />
      {automatic ? <input type="hidden" name="automatic" value="on" /> : null}

      <nav className="flex flex-wrap items-center gap-2 rounded-2xl panel p-3 xl:col-span-2" aria-label="مراحل کمپین">
        <span className="px-2 text-[11px] text-muted">مراحل کمپین</span>
        {[
          ["#promo-identity", "هویت"],
          ["#promo-value", "تخفیف"],
          ["#promo-code", "کد"],
          ["#promo-schedule", "زمان"],
          ["#promo-targets", "مخاطب"],
        ].map(([href, label]) => (
          <a key={href} href={href} className="rounded-full border border-rule px-3 py-1.5 text-[11px] text-ink-2 transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent">{label}</a>
        ))}
        <span className="ms-auto hidden text-[11px] text-muted sm:block">هر بخش را می‌توانید جمع کنید.</span>
      </nav>

      <div className="space-y-4">
        <FormSection id="promo-identity" step="۱" title="هویت کمپین" description="نام داخلی، عنوان مشتری‌پسند و پیامی که در فروشگاه دیده می‌شود.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="field sm:col-span-2"><label htmlFor="internalName">نام داخلی (برای مدیر)</label><input id="internalName" name="internalName" required defaultValue={initial.internalName} className="input" /></div>
            <div className="field"><label htmlFor="title">عنوان مشتری‌پسند</label><input id="title" name="title" required value={title} onChange={(event) => setTitle(event.target.value)} className="input" /></div>
            <div className="field"><label htmlFor="priority">اولویت</label><input id="priority" name="priority" type="number" min={0} defaultValue={initial.priority} className="input" dir="ltr" /></div>
            <div className="field sm:col-span-2"><label htmlFor="description">توضیح داخلی</label><textarea id="description" name="description" rows={2} defaultValue={initial.description} className="textarea" /></div>
            <div className="field sm:col-span-2"><label htmlFor="message">پیام روی فروشگاه</label><textarea id="message" name="message" rows={3} value={message} onChange={(event) => setMessage(event.target.value)} className="textarea" placeholder="مثلاً: تا پایان هفته، ۱۵٪ تخفیف روی کالکسیون نور" /></div>
            <div className="field sm:col-span-2"><label htmlFor="bannerImage">تصویر کمپین (URL داخلی)</label><input id="bannerImage" name="bannerImage" defaultValue={initial.bannerImage} className="input" dir="ltr" placeholder="/images/editorial/campaign-glow.jpg" /></div>
          </div>
        </FormSection>

        <FormSection id="promo-value" step="۲" title="نوع و دامنهٔ تخفیف" description="درصد یا مبلغ ثابت، دامنهٔ محصول/دسته/سفارش/ارسال و سقف‌ها.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="field">
              <label htmlFor="type">نوع تخفیف</label>
              <select id="type" name="type" value={type} onChange={(event) => setType(event.target.value)} className="select">
                <option value="PERCENT">درصدی</option>
                <option value="FIXED">مبلغ ثابت</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="scope">دامنه</label>
              <select id="scope" name="scope" value={scope} onChange={(event) => setScope(event.target.value)} className="select">
                {Object.entries(PROMOTION_SCOPE_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="value">{type === "PERCENT" ? "درصد تخفیف" : "مبلغ تخفیف (تومان)"}</label>
              <input id="value" name="value" type="number" min={0} value={value} onChange={(event) => setValue(Number(event.target.value))} className="input" dir="ltr" />
            </div>
            <div className="field">
              <label htmlFor="minSubtotal">حداقل مبلغ خرید</label>
              <input id="minSubtotal" name="minSubtotal" type="number" min={0} value={minSubtotal} onChange={(event) => setMinSubtotal(Number(event.target.value))} className="input" dir="ltr" />
            </div>
            <div className="field"><label htmlFor="maxDiscount">سقف تخفیف (تومان)</label><input id="maxDiscount" name="maxDiscount" type="number" min={0} defaultValue={initial.maxDiscount ?? ""} className="input" dir="ltr" placeholder="بدون سقف" /></div>
            <div className="field"><label htmlFor="maxUses">سقف کل استفاده</label><input id="maxUses" name="maxUses" type="number" min={1} defaultValue={initial.maxUses ?? ""} className="input" dir="ltr" placeholder="بدون محدودیت" /></div>
            <div className="field"><label htmlFor="perUserLimit">سقف هر مشتری</label><input id="perUserLimit" name="perUserLimit" type="number" min={1} defaultValue={initial.perUserLimit ?? ""} className="input" dir="ltr" placeholder="بدون محدودیت" /></div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="stackable" checked={stackable} onChange={(event) => setStackable(event.target.checked)} className="checkbox" /> قابل ترکیب با تخفیف‌های دیگر</label>
            </div>
          </div>
        </FormSection>

        <FormSection id="promo-code" step="۳" title="کد تخفیف" description="کمپین خودکار بدون کد اجرا می‌شود؛ کمپین کددار در سبد خرید وارد می‌شود.">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" checked={automatic} onChange={(event) => setAutomatic(event.target.checked)} className="checkbox" />
              کمپین خودکار (بدون نیاز به وارد کردن کد)
            </label>
            <div className={`field sm:col-span-2 ${automatic ? "opacity-40" : ""}`}>
              <label htmlFor="code">کد تخفیف</label>
              <input id="code" name="code" value={automatic ? "" : code} onChange={(event) => setCode(event.target.value)} disabled={automatic} className="input uppercase" dir="ltr" placeholder="AZIN10" />
            </div>
          </div>
        </FormSection>

        <FormSection id="promo-schedule" step="۴" title="زمان‌بندی و وضعیت" description="بازهٔ فعال بودن کمپین به‌صورت خودکار در قیمت‌گذاری بررسی می‌شود.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="field"><label htmlFor="startsAt">شروع</label><input id="startsAt" name="startsAt" type="datetime-local" defaultValue={toInputDate(initial.startsAt)} className="input" dir="ltr" /></div>
            <div className="field"><label htmlFor="endsAt">پایان</label><input id="endsAt" name="endsAt" type="datetime-local" defaultValue={toInputDate(initial.endsAt)} className="input" dir="ltr" /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={initial.isActive} className="checkbox" /> فعال</label>
          </div>
        </FormSection>

        <FormSection id="promo-targets" step="۵" title="محصولات، دسته‌ها و استثناها" description="برای کمپین محصولی یا دسته‌ای، واجد شرایط‌ها و استثناها را انتخاب کنید." open={scope === "PRODUCTS" || scope === "CATEGORIES"}>
          {scope === "PRODUCTS" || scope === "CATEGORIES" ? (
            <div>
              <div className="grid gap-2 sm:grid-cols-2">
                {categories.map((category) => (
                  <label key={category.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-paper-2"><input type="checkbox" checked={targetCategoryIds.includes(category.id)} onChange={() => toggle(targetCategoryIds, category.id, setTargetCategoryIds)} className="checkbox" /> {category.name}</label>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-2">
                <input value={productSearch} onChange={(event) => setProductSearch(event.target.value)} className="input h-9 min-h-9 text-xs" placeholder="جست‌وجوی محصول برای انتخاب" />
                <span className="text-xs text-muted">{targetProductIds.length} انتخاب</span>
              </div>
              <details className="mt-3 rounded-xl border border-rule">
                <summary className="px-3 py-2 text-xs">انتخاب محصولات ({filteredProducts.length})</summary>
                <div className="max-h-64 overflow-y-auto border-t border-rule p-3">
                  {filteredProducts.map((product) => (
                    <label key={product.id} className="flex items-center gap-2 rounded-lg px-2 py-1 text-xs hover:bg-paper-2"><input type="checkbox" checked={targetProductIds.includes(product.id)} onChange={() => toggle(targetProductIds, product.id, setTargetProductIds)} className="checkbox" /> {product.name}</label>
                  ))}
                </div>
              </details>
              <details className="mt-3 rounded-xl border border-rule">
                <summary className="px-3 py-2 text-xs">استثناها</summary>
                <div className="max-h-56 overflow-y-auto border-t border-rule p-3">
                  {categories.map((category) => (
                    <label key={`excluded-${category.id}`} className="flex items-center gap-2 rounded-lg px-2 py-1 text-xs hover:bg-paper-2"><input type="checkbox" checked={excludedCategoryIds.includes(category.id)} onChange={() => toggle(excludedCategoryIds, category.id, setExcludedCategoryIds)} className="checkbox" /> دسته: {category.name}</label>
                  ))}
                  {products.slice(0, 80).map((product) => (
                    <label key={`excluded-product-${product.id}`} className="flex items-center gap-2 rounded-lg px-2 py-1 text-xs hover:bg-paper-2"><input type="checkbox" checked={excludedProductIds.includes(product.id)} onChange={() => toggle(excludedProductIds, product.id, setExcludedProductIds)} className="checkbox" /> محصول: {product.name}</label>
                  ))}
                </div>
              </details>
            </div>
          ) : (
            <p className="text-sm leading-7 text-muted">این دامنه (کل سفارش، ارسال یا کل محصولات) به انتخاب محصول یا دسته نیاز ندارد. اگر دامنه را به «محصولات انتخابی» یا «دسته‌بندی‌ها» تغییر دهید، گزینه‌های واجد شرایط اینجا نمایش داده می‌شوند.</p>
          )}
        </FormSection>

        <div className="sticky bottom-3 z-20 flex flex-wrap items-center gap-3 rounded-2xl border border-rule bg-card p-3 shadow-[var(--shadow-card)]">
          <button type="submit" disabled={pending} className="btn btn-primary">{pending ? "در حال ذخیره" : initial.id ? "ذخیرهٔ تغییرات" : "ایجاد کمپین"}</button>
          <span className="text-xs text-muted">تغییرات پس از ذخیره روی فروشگاه اعمال می‌شود.</span>
          <FormStatus state={state} />
        </div>
      </div>

      <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
        <div className="flex items-center justify-between gap-2 rounded-2xl panel px-4 py-3">
          <span className="flex items-center gap-2 text-sm"><Sparkles className="h-4 w-4 text-accent" /> پیش‌نمایش زنده</span>
          <span className="badge">{automatic ? "خودکار" : "کددار"}</span>
        </div>
        <div className="overflow-hidden rounded-[20px] border border-rule bg-paper-2">
          {initial.bannerImage ? (
            <div className="relative aspect-[16/9] bg-blush">
              <img src={initial.bannerImage} alt="" className="h-full w-full object-cover" />
              <span className="absolute start-3 top-3 rounded-full bg-card/95 px-2.5 py-1 text-[11px] text-accent">کمپین آذین</span>
            </div>
          ) : (
            <div className="flex aspect-[16/9] items-center justify-center bg-gradient-to-br from-blush via-paper-2 to-lavender text-muted">
              <ImageIcon className="h-8 w-8" strokeWidth={1.3} />
            </div>
          )}
          <div className="p-5">
            <p className="label">کمپین آذین</p>
            <h2 className="mt-2 font-display text-2xl leading-snug">{title || "عنوان کمپین"}</h2>
            <p className="mt-3 text-sm leading-7 text-ink-2">{message || "پیام کمپین اینجا نمایش داده می‌شود."}</p>
            <div className="mt-5 flex items-center justify-between gap-3 border-t border-rule pt-4">
              <span className="badge badge-accent">
                {type === "PERCENT" ? `${value}٪ تخفیف` : `${formatToman(value)} تخفیف`}
              </span>
              <span className="text-xs text-muted">{PROMOTION_SCOPE_LABELS[scope as keyof typeof PROMOTION_SCOPE_LABELS]}</span>
            </div>
            {minSubtotal > 0 ? <p className="mt-3 text-xs text-muted">حداقل خرید {formatToman(minSubtotal)}</p> : null}
            {!automatic && code ? <p className="mt-3 text-xs text-accent">کد: <span dir="ltr" className="font-medium">{code}</span></p> : null}
            <p className="mt-2 text-xs text-muted">{automatic ? "فعال به‌صورت خودکار" : "با وارد کردن کد در سبد خرید"}</p>
          </div>
        </div>
        <div className="rounded-2xl panel p-4 text-xs leading-6 text-muted">
          <p className="mb-2 flex items-center gap-1 font-medium text-ink"><Plus className="h-3.5 w-3.5" /> قاعدهٔ ترکیب</p>
          {stackable ? "این کمپین با کدها و تخفیف‌های دیگر ترکیب می‌شود." : "این کمپین با تخفیف خودکار دیگر یا کد غیرقابل‌ترکیب جمع نمی‌شود."}
          <p className="mt-2">تخفیف خودکار فقط در بازهٔ زمانی فعال روی قیمت‌ها اعمال می‌شود. قیمت‌ها هنگام Checkout دوباره از سرور خوانده می‌شوند.</p>
        </div>
      </aside>
    </form>
  );
}
