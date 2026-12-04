import Link from "next/link";
import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { promotionInclude, promotionState } from "@/lib/promotions";
import { formatDate, formatToman, toPersianDigits } from "@/lib/text";
import { PROMOTION_SCOPE_LABELS, PROMOTION_STATE_LABELS } from "@/lib/constants";
import { Alert } from "@/components/ui/primitives";
import { deletePromotionAction, togglePromotionAction } from "@/server/actions/admin";
import { PromotionForm, type PromotionFormValues } from "@/components/admin/promotion-form";
import { ConfirmAction } from "@/components/admin/confirm-action";
import { adminPath } from "@/lib/admin-path";

export const dynamic = "force-dynamic";

const tone: Record<string, string> = {
  ACTIVE: "badge-success",
  SCHEDULED: "badge-warning",
  EXPIRED: "badge",
  DISABLED: "badge-danger",
};

function dateInput(value: Date | null): string {
  return value ? value.toISOString() : "";
}

export default async function AdminPromotionsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; saved?: string; error?: string }>;
}) {
  const { edit, saved, error } = await searchParams;
  const [promotions, products, categories] = await Promise.all([
    db.coupon.findMany({ include: promotionInclude, orderBy: [{ priority: "desc" }, { createdAt: "desc" }] }),
    db.product.findMany({ where: { status: { not: "ARCHIVED" } }, orderBy: { name: "asc" }, select: { id: true, name: true, categoryId: true } }),
    db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
  ]);
  const editing = edit ? promotions.find((promotion) => promotion.id === edit) : null;
  const now = new Date();
  const initial: PromotionFormValues = editing
    ? {
        id: editing.id,
        internalName: editing.internalName ?? "",
        title: editing.title ?? editing.code ?? "",
        description: editing.description ?? "",
        message: editing.message ?? "",
        bannerImage: editing.bannerImage ?? "",
        code: editing.code ?? "",
        type: editing.type,
        scope: editing.scope,
        automatic: editing.automatic,
        priority: editing.priority,
        stackable: editing.stackable,
        value: editing.value,
        minSubtotal: editing.minSubtotal,
        maxDiscount: editing.maxDiscount,
        maxUses: editing.maxUses,
        perUserLimit: editing.perUserLimit,
        startsAt: dateInput(editing.startsAt),
        endsAt: dateInput(editing.endsAt),
        isActive: editing.isActive,
        targetProductIds: editing.targetProducts.map((row) => row.productId),
        targetCategoryIds: editing.targetCategories.map((row) => row.categoryId),
        excludedProductIds: editing.excludedProducts.map((row) => row.productId),
        excludedCategoryIds: editing.excludedCategories.map((row) => row.categoryId),
      }
    : {
        internalName: "",
        title: "",
        description: "",
        message: "",
        bannerImage: "",
        code: "",
        type: "PERCENT",
        scope: "PRODUCTS",
        automatic: false,
        priority: 0,
        stackable: false,
        value: 10,
        minSubtotal: 0,
        maxDiscount: null,
        maxUses: null,
        perUserLimit: null,
        startsAt: "",
        endsAt: "",
        isActive: true,
        targetProductIds: [],
        targetCategoryIds: [],
        excludedProductIds: [],
        excludedCategoryIds: [],
      };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl">کمپین‌ها و تخفیف‌ها</h1>
          <p className="mt-1 text-xs text-muted">کمپین خودکار، کد تخفیف، تخفیف محصول یا دسته و ارسال رایگان، همه از یک موتور قیمت‌گذاری.</p>
        </div>
        <Link href={adminPath("/promotions")} className="btn btn-sm"><Plus className="h-4 w-4" /> کمپین جدید</Link>
      </div>

      {saved ? <Alert tone="success">کمپین ذخیره شد.</Alert> : null}
      {error ? <Alert tone="danger">{error}</Alert> : null}

      <div className="grid gap-6">
        <div className="admin-table-wrap panel">
          <table className="table min-w-[980px]">
            <thead><tr><th>کمپین</th><th>نوع</th><th>دامنه</th><th>تخفیف</th><th>بازه</th><th>استفاده</th><th>وضعیت</th><th>اولویت</th><th /></tr></thead>
            <tbody>
              {promotions.map((promotion) => {
                const state = promotionState(promotion, now);
                return (
                  <tr key={promotion.id}>
                    <td className="text-sm">
                      {promotion.title ?? promotion.internalName ?? "بدون عنوان"}
                      <span className="mt-0.5 block text-[11px] text-muted">{promotion.internalName}</span>
                    </td>
                    <td className="text-xs">{promotion.automatic ? "خودکار" : <span dir="ltr">{promotion.code}</span>}</td>
                    <td className="text-xs">{PROMOTION_SCOPE_LABELS[promotion.scope]}</td>
                    <td className="num text-xs">
                      {promotion.type === "PERCENT" ? `${toPersianDigits(promotion.value)}٪` : formatToman(promotion.value)}
                      {promotion.maxDiscount ? <span className="mt-0.5 block text-[11px] text-muted">سقف {formatToman(promotion.maxDiscount)}</span> : null}
                    </td>
                    <td className="text-[11px] text-muted">
                      {promotion.startsAt ? formatDate(promotion.startsAt) : "بدون شروع"}
                      <span className="block">تا {promotion.endsAt ? formatDate(promotion.endsAt) : "نامحدود"}</span>
                    </td>
                    <td className="num text-xs">{toPersianDigits(promotion.usedCount)}{promotion.maxUses ? ` / ${toPersianDigits(promotion.maxUses)}` : ""}</td>
                    <td><span className={`badge ${tone[state]}`}>{PROMOTION_STATE_LABELS[state]}</span></td>
                    <td className="num text-xs">{toPersianDigits(promotion.priority)}</td>
                    <td>
                      <div className="flex items-center gap-3">
                        <Link href={adminPath(`/promotions?edit=${promotion.id}`)} className="text-xs underline underline-offset-4 hover:text-accent">ویرایش</Link>
                        <form action={togglePromotionAction}><input type="hidden" name="id" value={promotion.id} /><button type="submit" className="text-xs text-muted underline underline-offset-4 hover:text-accent">{promotion.isActive ? "غیرفعال" : "فعال"}</button></form>
                        <ConfirmAction action={deletePromotionAction} fields={{ id: promotion.id }} title="حذف کمپین" description={`کمپین «${promotion.title ?? promotion.internalName}» حذف شود؟ اگر استفاده شده باشد، فقط غیرفعال می‌شود.`} trigger="حذف" />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {promotions.length === 0 ? <p className="p-6 text-sm text-muted">هنوز کمپینی ساخته نشده است.</p> : null}
        </div>

        <section className="panel p-5">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-xl">{editing ? "ویرایش کمپین" : "ساخت کمپین جدید"}</h2>
            {editing ? <Link href={adminPath("/promotions")} className="text-xs text-muted underline underline-offset-4">انصراف از ویرایش</Link> : null}
          </div>
          <PromotionForm initial={initial} products={products} categories={categories} />
        </section>
      </div>
    </div>
  );
}
