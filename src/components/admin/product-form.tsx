"use client";

import { useActionState, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2, Upload } from "lucide-react";
import { saveProductAction, type AdminState } from "@/server/actions/admin";
import { FormStatus } from "@/components/ui/primitives";
import { HAIR_TYPE_LABELS, PRODUCT_STATUS_LABELS, SKIN_TYPE_LABELS } from "@/lib/constants";

type Variant = {
  id?: string;
  name: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  imageUrl: string | null;
  isActive: boolean;
};
type ImageItem = { url: string; alt: string };
type Ingredient = { name: string; note: string };
type Attribute = { label: string; value: string };

export type ProductFormData = {
  id?: string;
  name: string;
  slug: string;
  subtitle: string;
  description: string;
  howToUse: string;
  ingredientsText: string;
  warnings: string;
  manufacturer: string;
  countryOfOrigin: string;
  purposes: string;
  seoTitle: string;
  seoDescription: string;
  status: string;
  barcode: string;
  lowStockThreshold: number;
  tags: string;
  isFeatured: boolean;
  skinTypes: string[];
  hairTypes: string[];
  collectionIds: string[];
  labelIds: string[];
  variants: Variant[];
  images: ImageItem[];
  ingredients: Ingredient[];
  attributes: Attribute[];
  categoryId: string;
  brandId: string;
};

export function ProductForm({
  initial,
  categories,
  brands,
  collections,
  labels,
}: {
  initial: ProductFormData;
  categories: Array<{ id: string; name: string }>;
  brands: Array<{ id: string; name: string }>;
  collections: Array<{ id: string; title: string }>;
  labels: Array<{ id: string; name: string; color: string; textColor: string }>;
}) {
  const [state, formAction, pending] = useActionState<AdminState, FormData>(saveProductAction, null);
  useEffect(() => {
    if (state?.redirect) window.location.assign(state.redirect);
  }, [state]);
  const [variants, setVariants] = useState<Variant[]>(initial.variants);
  const [images, setImages] = useState<ImageItem[]>(initial.images);
  const [ingredients, setIngredients] = useState<Ingredient[]>(initial.ingredients);
  const [attributes, setAttributes] = useState<Attribute[]>(initial.attributes);
  const [skinTypes, setSkinTypes] = useState<string[]>(initial.skinTypes);
  const [hairTypes, setHairTypes] = useState<string[]>(initial.hairTypes);
  const [collectionIds, setCollectionIds] = useState<string[]>(initial.collectionIds);
  const [labelIds, setLabelIds] = useState<string[]>(initial.labelIds);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [name, setName] = useState(initial.name);

  const toggle = (list: string[], value: string, setter: (next: string[]) => void) => {
    setter(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  };

  const uploadImage = async (files: FileList) => {
    setUploadError(null);
    setUploading(true);
    try {
      const all = Array.from(files);
      for (let index = 0; index < all.length; index += 1) {
        setUploadStatus(`${index + 1} از ${all.length}`);
        const body = new FormData();
        body.set("file", all[index]);
        const response = await fetch("/api/uploads", { method: "POST", body });
        const data = (await response.json()) as { url?: string; error?: string };
        if (!response.ok || !data.url) throw new Error(data.error ?? "بارگذاری تصویر ممکن نشد.");
        setImages((list) => [...list, { url: data.url!, alt: name || "تصویر محصول" }]);
      }
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "بارگذاری تصویر ممکن نشد.");
    } finally {
      setUploading(false);
      setUploadStatus("");
    }
  };

  const moveImage = (index: number, direction: -1 | 1) => {
    setImages((list) => {
      const target = index + direction;
      if (target < 0 || target >= list.length) return list;
      const copy = [...list];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  };

  return (
    <form action={formAction} className="space-y-8">
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
      <input type="hidden" name="variants" value={JSON.stringify(variants)} />
      <input type="hidden" name="images" value={JSON.stringify(images)} />
      <input type="hidden" name="ingredients" value={JSON.stringify(ingredients)} />
      <input type="hidden" name="attributes" value={JSON.stringify(attributes)} />
      {skinTypes.map((type) => <input key={type} type="hidden" name="skinTypes" value={type} />)}
      {hairTypes.map((type) => <input key={type} type="hidden" name="hairTypes" value={type} />)}
      {collectionIds.map((id) => <input key={id} type="hidden" name="collectionIds" value={id} />)}
      {labelIds.map((id) => <input key={id} type="hidden" name="labelIds" value={id} />)}

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-4">
        <div>
          <h1 className="text-3xl">{initial.id ? "ویرایش محصول" : "محصول جدید"}</h1>
          <p className="mt-1 text-xs text-muted">تغییرات پس از ذخیره در فروشگاه اعمال می‌شود.</p>
        </div>
        <div className="flex items-center gap-3">
          <button type="submit" disabled={pending} className="btn btn-primary">{pending ? "در حال ذخیره" : "ذخیرهٔ محصول"}</button>
        </div>
      </div>

      <FormStatus state={state} />

      <nav className="flex flex-wrap items-center gap-2 rounded-2xl panel p-3" aria-label="بخش‌های محصول">
        <span className="px-2 text-[11px] text-muted">بخش‌های محصول</span>
        {[
          ["#product-main", "اطلاعات"],
          ["#product-variants", "تنوع و قیمت"],
          ["#product-images", "تصاویر"],
          ["#product-ingredients", "ترکیبات"],
          ["#product-attributes", "مشخصات"],
          ["#product-usage", "استفاده"],
          ["#product-collections", "کالکسیون"],
          ["#product-labels", "برچسب"],
          ["#product-seo", "SEO"],
        ].map(([href, label]) => (
          <a key={href} href={href} className="rounded-full border border-rule px-3 py-1.5 text-[11px] text-ink-2 transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent">{label}</a>
        ))}
      </nav>

      <div className="grid gap-8 xl:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-8">
          <section id="product-main" className="panel scroll-mt-28 p-5">
            <h2 className="text-lg">اطلاعات اصلی</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="field sm:col-span-2">
                <label htmlFor="name">نام محصول</label>
                <input id="name" name="name" required value={name} onChange={(event) => setName(event.target.value)} className="input" />
              </div>
              <div className="field">
                <label htmlFor="slug">نامک URL (لاتین)</label>
                <input id="slug" name="slug" defaultValue={initial.slug} className="input" dir="ltr" placeholder="serum-vitamin-c" />
              </div>
              <div className="field">
                <label htmlFor="subtitle">زیرعنوان</label>
                <input id="subtitle" name="subtitle" defaultValue={initial.subtitle} className="input" />
              </div>
              <div className="field sm:col-span-2">
                <label htmlFor="description">توضیح محصول</label>
                <textarea id="description" name="description" required rows={5} defaultValue={initial.description} className="textarea" />
              </div>
              <div className="field">
                <label htmlFor="categoryId">دسته‌بندی</label>
                <select id="categoryId" name="categoryId" defaultValue={initial.categoryId} className="select">
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="brandId">برند</label>
                <select id="brandId" name="brandId" defaultValue={initial.brandId} className="select">
                  {brands.map((brand) => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
                </select>
              </div>
              <div className="field sm:col-span-2">
                <label htmlFor="purposes">کاربردها (با ویرگول جدا کنید)</label>
                <input id="purposes" name="purposes" defaultValue={initial.purposes} className="input" placeholder="آبرسانی، آرامش، درخشش" />
              </div>
              <div className="field">
                <label htmlFor="status">وضعیت محصول</label>
                <select id="status" name="status" defaultValue={initial.status} className="select">
                  {Object.entries(PRODUCT_STATUS_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="barcode">بارکد</label>
                <input id="barcode" name="barcode" defaultValue={initial.barcode} className="input" dir="ltr" />
              </div>
              <div className="field">
                <label htmlFor="lowStockThreshold">آستانهٔ کم‌موجودی</label>
                <input id="lowStockThreshold" name="lowStockThreshold" type="number" min={0} defaultValue={initial.lowStockThreshold} className="input" dir="ltr" />
              </div>
              <div className="field">
                <label htmlFor="tags">برچسب‌های جست‌وجو</label>
                <input id="tags" name="tags" defaultValue={initial.tags} className="input" placeholder="روتین، وگان، پرفروش" />
              </div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isFeatured" defaultChecked={initial.isFeatured} className="checkbox" /> نمایش در محصولات ویژه</label>
            </div>
          </section>

          <section id="product-variants" className="panel scroll-mt-28 p-5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg">تنوع‌ها و قیمت</h2>
              <button
                type="button"
                onClick={() => setVariants((list) => [...list, { name: "", sku: `AZ-${Date.now().toString().slice(-8)}`, price: 0, compareAtPrice: null, stock: 0, imageUrl: null, isActive: true }])}
                className="btn btn-sm"
              >
                <Plus className="h-3.5 w-3.5" /> افزودن تنوع
              </button>
            </div>
            <div className="mt-4 space-y-4">
              {variants.map((variant, index) => (
                <div key={variant.id ?? `new-${index}`} className="border border-rule p-4">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="field">
                      <label>نام تنوع</label>
                      <input aria-label="نام تنوع" value={variant.name} onChange={(event) => setVariants((list) => list.map((row, i) => i === index ? { ...row, name: event.target.value } : row))} className="input" placeholder="۵۰ میلی‌لیتر" />
                    </div>
                    <div className="field">
                      <label>SKU</label>
                      <input aria-label="SKU" value={variant.sku} onChange={(event) => setVariants((list) => list.map((row, i) => i === index ? { ...row, sku: event.target.value } : row))} className="input" dir="ltr" />
                    </div>
                    <div className="field">
                      <label>قیمت (تومان)</label>
                      <input aria-label="قیمت تنوع" type="number" min={0} value={variant.price} onChange={(event) => setVariants((list) => list.map((row, i) => i === index ? { ...row, price: Number(event.target.value) } : row))} className="input" dir="ltr" />
                    </div>
                    <div className="field">
                      <label>قیمت قبل از تخفیف</label>
                      <input aria-label="قیمت قبل از تخفیف" type="number" min={0} value={variant.compareAtPrice ?? ""} onChange={(event) => setVariants((list) => list.map((row, i) => i === index ? { ...row, compareAtPrice: event.target.value ? Number(event.target.value) : null } : row))} className="input" dir="ltr" />
                    </div>
                    <div className="field">
                      <label>موجودی</label>
                      <input aria-label="موجودی تنوع" type="number" min={0} value={variant.stock} onChange={(event) => setVariants((list) => list.map((row, i) => i === index ? { ...row, stock: Number(event.target.value) } : row))} className="input" dir="ltr" />
                    </div>
                    <div className="field">
                      <label>تصویر این تنوع</label>
                      <select aria-label="تصویر تنوع" value={variant.imageUrl ?? ""} onChange={(event) => setVariants((list) => list.map((row, i) => i === index ? { ...row, imageUrl: event.target.value || null } : row))} className="select text-xs">
                        <option value="">بدون تصویر مستقل</option>
                        {images.map((image) => <option key={image.url} value={image.url}>{image.alt || image.url}</option>)}
                      </select>
                    </div>
                    <div className="flex items-end justify-between gap-2">
                      <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={variant.isActive} onChange={(event) => setVariants((list) => list.map((row, i) => i === index ? { ...row, isActive: event.target.checked } : row))} className="checkbox" /> فعال</label>
                      <button type="button" disabled={variants.length === 1} onClick={() => setVariants((list) => list.filter((_, i) => i !== index))} className="icon-btn text-muted hover:text-danger" aria-label="حذف تنوع"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section id="product-images" className="panel scroll-mt-28 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg">تصاویر</h2>
              <label className="btn btn-sm cursor-pointer">
                <Upload className="h-3.5 w-3.5" /> {uploading ? `بارگذاری ${uploadStatus}` : "بارگذاری تصویر"}
                <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={uploading} onChange={(event) => { if (event.target.files?.length) void uploadImage(event.target.files); event.target.value = ""; }} />
              </label>
            </div>
            {uploadError ? <p className="mt-2 text-xs text-danger">{uploadError}</p> : null}
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {images.map((image, index) => (
                <div key={`${image.url}-${index}`} className="border border-rule p-2">
                  <div className="relative aspect-[4/5] bg-paper-2">
                    <img src={image.url} alt={image.alt} className="h-full w-full object-cover" />
                    {index === 0 ? <span className="absolute start-1 top-1 badge badge-accent text-[11px]">تصویر اصلی</span> : null}
                  </div>
                  <input value={image.alt} onChange={(event) => setImages((list) => list.map((row, i) => i === index ? { ...row, alt: event.target.value } : row))} className="input mt-2 h-9 min-h-9 text-xs" placeholder="متن جایگزین" />
                  <div className="mt-2 flex items-center gap-1">
                    <button type="button" disabled={index === 0} onClick={() => moveImage(index, -1)} className="icon-btn h-8 w-8 disabled:opacity-30" aria-label="تصویر قبلی"><ArrowUp className="h-3.5 w-3.5" /></button>
                    <button type="button" disabled={index === images.length - 1} onClick={() => moveImage(index, 1)} className="icon-btn h-8 w-8 disabled:opacity-30" aria-label="تصویر بعدی"><ArrowDown className="h-3.5 w-3.5" /></button>
                    <input value={image.url} onChange={(event) => setImages((list) => list.map((row, i) => i === index ? { ...row, url: event.target.value } : row))} className="input h-8 min-h-8 flex-1 text-[11px]" dir="ltr" />
                    <button type="button" disabled={images.length === 1} onClick={() => setImages((list) => list.filter((_, i) => i !== index))} className="icon-btn h-8 w-8 text-muted hover:text-danger" aria-label="حذف تصویر"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <input id="new-image-url" className="input h-9 min-h-9 text-xs" dir="ltr" placeholder="/images/products/example.jpg" />
              <button type="button" className="btn btn-sm" onClick={() => { const input = document.getElementById("new-image-url") as HTMLInputElement | null; if (!input?.value.trim()) return; setImages((list) => [...list, { url: input.value.trim(), alt: name || "تصویر محصول" }]); input.value = ""; }}>افزودن URL</button>
            </div>
          </section>

          <section id="product-ingredients" className="panel scroll-mt-28 p-5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg">ترکیبات</h2>
              <button type="button" onClick={() => setIngredients((list) => [...list, { name: "", note: "" }])} className="btn btn-sm"><Plus className="h-3.5 w-3.5" /> افزودن</button>
            </div>
            <div className="mt-4 grid gap-3">
              {ingredients.map((ingredient, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input value={ingredient.name} onChange={(event) => setIngredients((list) => list.map((row, i) => i === index ? { ...row, name: event.target.value } : row))} className="input" placeholder="نام ماده" />
                  <input value={ingredient.note} onChange={(event) => setIngredients((list) => list.map((row, i) => i === index ? { ...row, note: event.target.value } : row))} className="input" placeholder="توضیح کوتاه" />
                  <button type="button" onClick={() => setIngredients((list) => list.filter((_, i) => i !== index))} className="icon-btn text-muted hover:text-danger" aria-label="حذف"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
            <div className="field mt-4">
              <label htmlFor="ingredientsText">فهرست کامل مواد (INCI)</label>
              <textarea id="ingredientsText" name="ingredientsText" rows={3} defaultValue={initial.ingredientsText} className="textarea" dir="ltr" />
            </div>
          </section>

          <section id="product-attributes" className="panel scroll-mt-28 p-5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg">مشخصات</h2>
              <button type="button" onClick={() => setAttributes((list) => [...list, { label: "", value: "" }])} className="btn btn-sm"><Plus className="h-3.5 w-3.5" /> افزودن</button>
            </div>
            <div className="mt-4 grid gap-3">
              {attributes.map((attribute, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input value={attribute.label} onChange={(event) => setAttributes((list) => list.map((row, i) => i === index ? { ...row, label: event.target.value } : row))} className="input" placeholder="عنوان" />
                  <input value={attribute.value} onChange={(event) => setAttributes((list) => list.map((row, i) => i === index ? { ...row, value: event.target.value } : row))} className="input" placeholder="مقدار" />
                  <button type="button" onClick={() => setAttributes((list) => list.filter((_, i) => i !== index))} className="icon-btn text-muted hover:text-danger" aria-label="حذف"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
          </section>

          <section id="product-usage" className="panel scroll-mt-28 p-5">
            <h2 className="text-lg">استفاده، هشدار و سازنده</h2>
            <div className="mt-4 grid gap-4">
              <div className="field"><label htmlFor="howToUse">روش استفاده</label><textarea id="howToUse" name="howToUse" rows={3} defaultValue={initial.howToUse} className="textarea" /></div>
              <div className="field"><label htmlFor="warnings">هشدارها و نگهداری</label><textarea id="warnings" name="warnings" rows={3} defaultValue={initial.warnings} className="textarea" /></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="field"><label htmlFor="manufacturer">سازنده</label><input id="manufacturer" name="manufacturer" defaultValue={initial.manufacturer} className="input" /></div>
                <div className="field"><label htmlFor="countryOfOrigin">کشور مبدأ</label><input id="countryOfOrigin" name="countryOfOrigin" defaultValue={initial.countryOfOrigin} className="input" /></div>
              </div>
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section id="product-suitable" className="panel scroll-mt-28 p-5">
            <h2 className="text-lg">مناسب برای</h2>
            <p className="mt-1 text-xs text-muted">نوع پوست</p>
            <div className="mt-3 grid gap-2">
              {Object.entries(SKIN_TYPE_LABELS).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 text-xs"><input type="checkbox" checked={skinTypes.includes(key)} onChange={() => toggle(skinTypes, key, setSkinTypes)} className="checkbox" /> {label}</label>
              ))}
            </div>
            <p className="mt-5 text-xs text-muted">نوع مو</p>
            <div className="mt-3 grid gap-2">
              {Object.entries(HAIR_TYPE_LABELS).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 text-xs"><input type="checkbox" checked={hairTypes.includes(key)} onChange={() => toggle(hairTypes, key, setHairTypes)} className="checkbox" /> {label}</label>
              ))}
            </div>
          </section>

          <section id="product-collections" className="panel scroll-mt-28 p-5">
            <h2 className="text-lg">کالکسیون‌ها</h2>
            <div className="mt-3 grid gap-2">
              {collections.map((collection) => (
                <label key={collection.id} className="flex items-center gap-2 text-xs"><input type="checkbox" checked={collectionIds.includes(collection.id)} onChange={() => toggle(collectionIds, collection.id, setCollectionIds)} className="checkbox" /> {collection.title}</label>
              ))}
            </div>
          </section>

          <section id="product-labels" className="panel scroll-mt-28 p-5">
            <h2 className="text-lg">برچسب‌های بازاریابی</h2>
            <div className="mt-3 grid gap-2">
              {labels.length === 0 ? <p className="text-xs text-muted">هنوز برچسبی ساخته نشده است.</p> : null}
              {labels.map((label) => (
                <label key={label.id} className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={labelIds.includes(label.id)} onChange={() => toggle(labelIds, label.id, setLabelIds)} className="checkbox" />
                  <span className="badge border-0" style={{ backgroundColor: label.color, color: label.textColor }}>{label.name}</span>
                </label>
              ))}
            </div>
          </section>

          <section id="product-seo" className="panel scroll-mt-28 p-5">
            <h2 className="text-lg">SEO</h2>
            <div className="mt-4 grid gap-4">
              <div className="field"><label htmlFor="seoTitle">عنوان متا</label><input id="seoTitle" name="seoTitle" defaultValue={initial.seoTitle} className="input" /></div>
              <div className="field"><label htmlFor="seoDescription">توضیح متا</label><textarea id="seoDescription" name="seoDescription" rows={3} defaultValue={initial.seoDescription} className="textarea" /></div>
            </div>
          </section>

          <div className="border border-rule bg-paper-2 p-4 text-xs leading-6 text-ink-2">
            تصویرها با فرمت WebP ذخیره می‌شوند. برای فروشگاه واقعی، از فضای ابری استفاده کنید؛ مسیر محلی فقط برای نسخهٔ نمایشی است.
          </div>
        </aside>
      </div>

      <div className="sticky bottom-3 z-20 flex flex-wrap items-center gap-3 rounded-2xl border border-rule bg-card p-3 shadow-[var(--shadow-card)]">
        <button type="submit" disabled={pending} className="btn btn-primary">{pending ? "در حال ذخیره" : initial.id ? "ذخیرهٔ تغییرات" : "ساخت محصول"}</button>
        <span className="text-xs text-muted">پس از ذخیره به فهرست محصولات برمی‌گردید.</span>
      </div>
    </form>
  );
}
