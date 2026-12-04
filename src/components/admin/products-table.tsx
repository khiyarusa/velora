"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { CheckSquare, Loader2, X } from "lucide-react";
import { bulkProductAction, type AdminState } from "@/server/actions/admin";
import { PRODUCT_STATUS_LABELS } from "@/lib/constants";
import { formatToman, toPersianDigits } from "@/lib/text";
import { cn } from "@/lib/utils";

export type AdminProductRow = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  image: string | null;
  category: string;
  regularPrice: number;
  salePrice: number | null;
  stock: number;
  lowStock: boolean;
  status: string;
  labels: Array<{ id: string; name: string; color: string; textColor: string }>;
  variants: number;
  updatedAt: string;
};

const statusTone: Record<string, string> = {
  ACTIVE: "badge-success",
  DRAFT: "badge-warning",
  ARCHIVED: "badge",
};

export function ProductsTable({
  products,
  categories,
  labels,
  basePath,
}: {
  products: AdminProductRow[];
  categories: Array<{ id: string; name: string }>;
  labels: Array<{ id: string; name: string }>;
  basePath: string;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [action, setAction] = useState("activate");
  const [value, setValue] = useState("");
  const [stockMode, setStockMode] = useState("add");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [state, setState] = useState<AdminState>(null);
  const [pending, startTransition] = useTransition();

  const allSelected = products.length > 0 && products.every((product) => selected.has(product.id));
  const selectedCount = selected.size;
  const actionLabel = useMemo(() => {
    const labelsMap: Record<string, string> = {
      activate: "فعال‌سازی",
      draft: "انتقال به پیش‌نویس",
      archive: "آرشیو",
      category: "تغییر دسته‌بندی",
      label: "افزودن برچسب",
      stock: stockMode === "set" ? "تنظیم موجودی" : "افزایش موجودی",
      discount: "ایجاد تخفیف گروهی",
    };
    return labelsMap[action] ?? action;
  }, [action, stockMode]);

  const toggle = (id: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    setSelected(allSelected ? new Set() : new Set(products.map((product) => product.id)));
  };

  const execute = () => {
    const formData = new FormData();
    formData.set("ids", JSON.stringify([...selected]));
    formData.set("action", action);
    formData.set("value", value);
    formData.set("stockMode", stockMode);
    setConfirmOpen(false);
    startTransition(async () => {
      const result = await bulkProductAction(null, formData);
      setState(result);
      if (result?.ok) setSelected(new Set());
    });
  };

  return (
    <div>
      {state?.error ? <p role="alert" className="mb-3 border border-danger/30 bg-danger/5 px-3 py-2 text-xs text-danger">{state.error}</p> : null}
      {state?.success ? <p role="status" className="mb-3 border border-success/30 bg-success/5 px-3 py-2 text-xs text-success">{state.success}</p> : null}

      {selectedCount > 0 ? (
        <div className="mb-3 flex flex-wrap items-center gap-2 border border-ink/20 bg-card p-3">
          <span className="flex items-center gap-2 text-xs"><CheckSquare className="h-4 w-4" /> {toPersianDigits(selectedCount)} انتخاب</span>
          <select value={action} onChange={(event) => setAction(event.target.value)} className="select h-9 min-h-9 w-44 text-xs" aria-label="عملیات گروهی">
            <option value="activate">فعال‌سازی</option>
            <option value="draft">پیش‌نویس</option>
            <option value="archive">آرشیو</option>
            <option value="category">تغییر دسته‌بندی</option>
            <option value="label">افزودن برچسب</option>
            <option value="stock">تغییر موجودی</option>
            <option value="discount">تخفیف گروهی</option>
          </select>
          {action === "category" ? (
            <select value={value} onChange={(event) => setValue(event.target.value)} className="select h-9 min-h-9 w-44 text-xs" aria-label="دسته‌بندی مقصد">
              <option value="">دسته‌بندی…</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          ) : action === "label" ? (
            <select value={value} onChange={(event) => setValue(event.target.value)} className="select h-9 min-h-9 w-44 text-xs" aria-label="برچسب">
              <option value="">برچسب…</option>
              {labels.map((label) => <option key={label.id} value={label.id}>{label.name}</option>)}
            </select>
          ) : action === "stock" || action === "discount" ? (
            <>
              {action === "stock" ? (
                <select value={stockMode} onChange={(event) => setStockMode(event.target.value)} className="select h-9 min-h-9 w-32 text-xs" aria-label="نوع تغییر موجودی">
                  <option value="add">افزایش</option>
                  <option value="set">تنظیم دقیق</option>
                </select>
              ) : null}
              <input value={value} onChange={(event) => setValue(event.target.value)} type="number" min={0} className="input h-9 min-h-9 w-32 text-xs" dir="ltr" aria-label="مقدار" placeholder={action === "discount" ? "درصد" : "تعداد"} />
            </>
          ) : null}
          <button type="button" onClick={() => setConfirmOpen(true)} disabled={pending} className="btn btn-sm btn-primary ms-auto">
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {actionLabel}
          </button>
          <button type="button" onClick={() => setSelected(new Set())} className="icon-btn h-9 w-9" aria-label="پاک کردن انتخاب"><X className="h-4 w-4" /></button>
        </div>
      ) : null}

      <div className="admin-table-wrap panel">
        <table className="table min-w-[1050px]">
          <thead>
            <tr>
              <th className="w-10"><input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="انتخاب همه" className="checkbox" /></th>
              <th>محصول</th>
              <th>SKU</th>
              <th>دسته</th>
              <th>قیمت</th>
              <th>موجودی</th>
              <th>وضعیت</th>
              <th>برچسب‌ها</th>
              <th>آخرین ویرایش</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id} className={selected.has(product.id) ? "bg-paper-2" : undefined}>
                <td><input type="checkbox" checked={selected.has(product.id)} onChange={() => toggle(product.id)} aria-label={`انتخاب ${product.name}`} className="checkbox" /></td>
                <td>
                  <div className="flex items-center gap-3">
                    <div className="relative h-14 w-12 shrink-0 overflow-hidden bg-paper-2">
                      {product.image ? <Image src={product.image} alt={product.name} width={96} height={120} className="h-full w-full object-cover" /> : null}
                    </div>
                    <div className="min-w-0">
                      <Link href={`${basePath}/products/${product.id}`} className="block max-w-56 truncate text-sm hover:text-accent">{product.name}</Link>
                      <span className="mt-0.5 block text-[11px] text-muted" dir="ltr">{product.slug}</span>
                      <span className="text-[11px] text-muted">{toPersianDigits(product.variants)} تنوع</span>
                    </div>
                  </div>
                </td>
                <td className="text-[11px]" dir="ltr">{product.sku}</td>
                <td className="text-xs text-muted">{product.category}</td>
                <td className="num text-xs">
                  {product.salePrice ? (
                    <>
                      <span className="block text-success">{formatToman(product.salePrice)}</span>
                      <span className="text-[11px] text-muted line-through">{formatToman(product.regularPrice)}</span>
                    </>
                  ) : formatToman(product.regularPrice)}
                </td>
                <td>
                  <span className={cn("num text-xs", product.stock === 0 ? "text-danger" : product.lowStock ? "text-accent" : "")}>{toPersianDigits(product.stock)}</span>
                  {product.lowStock ? <span className="mt-0.5 block text-[11px] text-accent">کم‌موجود</span> : null}
                </td>
                <td><span className={cn("badge", statusTone[product.status])}>{PRODUCT_STATUS_LABELS[product.status as keyof typeof PRODUCT_STATUS_LABELS] ?? product.status}</span></td>
                <td>
                  <div className="flex max-w-32 flex-wrap gap-1">
                    {product.labels.slice(0, 3).map((label) => <span key={label.id} className="badge border-0 text-[11px]" style={{ backgroundColor: label.color, color: label.textColor }}>{label.name}</span>)}
                  </div>
                </td>
                <td className="text-[11px] text-muted">{product.updatedAt}</td>
                <td>
                  <Link href={`${basePath}/products/${product.id}`} className="text-xs underline underline-offset-4 hover:text-accent">ویرایش</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {products.length === 0 ? <p className="p-8 text-sm text-muted">محصولی با این فیلترها پیدا نشد.</p> : null}
      </div>

      {confirmOpen ? (
        <div className="overlay-enter fixed inset-0 z-[500] flex items-center justify-center bg-ink/45 p-4" role="dialog" aria-modal="true" aria-label="تأیید عملیات گروهی">
          <div className="toast-enter w-full max-w-md border border-rule bg-paper p-6">
            <h2 className="text-xl">تأیید {actionLabel}</h2>
            <p className="mt-3 text-sm leading-7 text-ink-2">
              این عملیات روی {toPersianDigits(selectedCount)} محصول انتخاب‌شده اعمال می‌شود.
              {action === "archive" || action === "draft" ? " محصول از فروشگاه پنهان می‌شود، اما تاریخچهٔ سفارش‌ها حفظ خواهد شد." : ""}
              {action === "discount" ? ` تخفیف ${value}٪ برای محصولات یک کمپین خودکار ایجاد می‌کند.` : ""}
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmOpen(false)} className="btn btn-sm">انصراف</button>
              <button type="button" onClick={execute} className="btn btn-sm btn-primary">تأیید و اجرا</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
