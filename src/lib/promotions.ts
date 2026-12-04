import { cache } from "react";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

export const promotionInclude = {
  targetProducts: { select: { productId: true } },
  targetCategories: { select: { categoryId: true } },
  excludedProducts: { select: { productId: true } },
  excludedCategories: { select: { categoryId: true } },
} satisfies Prisma.CouponInclude;

export type Promotion = Prisma.CouponGetPayload<{ include: typeof promotionInclude }>;
export type PromotionState = "ACTIVE" | "SCHEDULED" | "EXPIRED" | "DISABLED";

export type PromotionLine = {
  productId: string;
  categoryId: string;
  unitPrice: number;
  originalUnitPrice: number;
  quantity: number;
  lineTotal: number;
  promotionId: string | null;
  promotionTitle: string | null;
};

export type AppliedPromotion = {
  id: string;
  title: string;
  amount: number;
  scope: string;
};

export const getStorePromotions = cache(async (): Promise<Promotion[]> => {
  return db.coupon.findMany({
    where: { isActive: true },
    include: promotionInclude,
    orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
  });
});

export function promotionState(promotion: Pick<Promotion, "isActive" | "startsAt" | "endsAt">, now = new Date()): PromotionState {
  if (!promotion.isActive) return "DISABLED";
  if (promotion.startsAt && promotion.startsAt > now) return "SCHEDULED";
  if (promotion.endsAt && promotion.endsAt < now) return "EXPIRED";
  return "ACTIVE";
}

export function isPromotionLive(promotion: Promotion, now = new Date()): boolean {
  return promotionState(promotion, now) === "ACTIVE";
}

export function formatPromotionWindow(promotion: Pick<Promotion, "startsAt" | "endsAt">): string {
  const formatter = new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" });
  if (promotion.startsAt && promotion.endsAt) return `${formatter.format(promotion.startsAt)} تا ${formatter.format(promotion.endsAt)}`;
  if (promotion.endsAt) return `تا ${formatter.format(promotion.endsAt)}`;
  if (promotion.startsAt) return `از ${formatter.format(promotion.startsAt)}`;
  return "بدون محدودیت زمانی";
}

export function promotionDiscount(promotion: Promotion, base: number): number {
  if (base <= 0) return 0;
  const raw = promotion.type === "PERCENT" ? Math.round((base * promotion.value) / 100) : promotion.value;
  const capped = promotion.maxDiscount ? Math.min(raw, promotion.maxDiscount) : raw;
  return Math.max(0, Math.min(base, capped));
}

export function promotionMatchesProduct(
  promotion: Promotion,
  product: { id: string; categoryId: string; categoryParentId?: string | null },
): boolean {
  if (promotion.scope !== "PRODUCTS" && promotion.scope !== "CATEGORIES") return false;
  const categoryIds = [product.categoryId, product.categoryParentId].filter(Boolean) as string[];
  if (promotion.excludedProducts.some((row) => row.productId === product.id)) return false;
  if (promotion.excludedCategories.some((row) => categoryIds.includes(row.categoryId))) return false;
  const hasProductTargets = promotion.targetProducts.length > 0;
  const hasCategoryTargets = promotion.targetCategories.length > 0;
  if (!hasProductTargets && !hasCategoryTargets) return false;
  const productTarget = promotion.targetProducts.some((row) => row.productId === product.id);
  const categoryTarget = promotion.targetCategories.some((row) => categoryIds.includes(row.categoryId));
  if (promotion.scope === "PRODUCTS") return productTarget || categoryTarget;
  return categoryTarget;
}

export function bestProductPromotion(
  promotions: Promotion[],
  product: { id: string; categoryId: string; categoryParentId?: string | null },
  price: number,
  now = new Date(),
): { promotion: Promotion; discount: number } | null {
  const candidates = promotions
    .filter((promotion) => promotion.automatic && isPromotionLive(promotion, now) && promotionMatchesProduct(promotion, product))
    .filter((promotion) => promotion.maxUses === null || promotion.usedCount < promotion.maxUses)
    .map((promotion) => ({ promotion, discount: promotionDiscount(promotion, price) }))
    .filter((candidate) => candidate.discount > 0)
    .sort((a, b) => b.promotion.priority - a.promotion.priority || b.discount - a.discount);
  return candidates[0] ?? null;
}

export function priceVariant(
  product: { id: string; categoryId: string; categoryParentId?: string | null; compareAtPrice: number | null },
  variant: { price: number; compareAtPrice: number | null },
  promotions: Promotion[],
  now = new Date(),
) {
  const applied = bestProductPromotion(promotions, product, variant.price, now);
  const price = applied ? variant.price - applied.discount : variant.price;
  return {
    price,
    originalPrice: variant.price,
    compareAtPrice: applied ? variant.price : variant.compareAtPrice ?? product.compareAtPrice,
    promotion: applied
      ? {
          id: applied.promotion.id,
          title: applied.promotion.title ?? applied.promotion.internalName ?? "پیشنهاد ویژه",
          message: applied.promotion.message,
          percent: Math.round((applied.discount / Math.max(1, variant.price)) * 100),
        }
      : null,
    discount: applied?.discount ?? 0,
  };
}

function lineMatches(promotion: Promotion, line: PromotionLine): boolean {
  if (promotion.excludedProducts.some((row) => row.productId === line.productId)) return false;
  if (promotion.excludedCategories.some((row) => row.categoryId === line.categoryId)) return false;
  if (promotion.scope === "PRODUCTS") {
    return promotion.targetProducts.some((row) => row.productId === line.productId)
      || promotion.targetCategories.some((row) => row.categoryId === line.categoryId);
  }
  if (promotion.scope === "CATEGORIES") {
    return promotion.targetCategories.some((row) => row.categoryId === line.categoryId);
  }
  return true;
}

export type PromotionEvaluation = {
  valid: boolean;
  amount: number;
  message: string | null;
  label: string | null;
  promotion: Promotion | null;
};

export function evaluateCoupon(
  promotion: Promotion | null,
  lines: PromotionLine[],
  subtotal: number,
  shipping: number,
  now = new Date(),
): PromotionEvaluation {
  if (!promotion) return { valid: false, amount: 0, message: "کد تخفیف را وارد کنید.", label: null, promotion: null };
  if (!promotion.code) return { valid: false, amount: 0, message: "این کمپین کد تخفیف ندارد.", label: null, promotion: null };
  const state = promotionState(promotion, now);
  if (state === "SCHEDULED") return { valid: false, amount: 0, message: "زمان این کمپین هنوز آغاز نشده است.", label: null, promotion };
  if (state === "EXPIRED") return { valid: false, amount: 0, message: "این کمپین منقضی شده است.", label: null, promotion };
  if (state === "DISABLED") return { valid: false, amount: 0, message: "این کمپین فعال نیست.", label: null, promotion };
  if (promotion.maxUses !== null && promotion.usedCount >= promotion.maxUses) {
    return { valid: false, amount: 0, message: "ظرفیت این کمپین تکمیل شده است.", label: null, promotion };
  }
  if (!promotion.stackable && lines.some((line) => line.promotionId)) {
    return { valid: false, amount: 0, message: "این کد با تخفیف خودکار محصولات قابل ترکیب نیست.", label: null, promotion };
  }

  let base = subtotal;
  if (promotion.scope === "SHIPPING") base = shipping;
  if (promotion.scope === "PRODUCTS" || promotion.scope === "CATEGORIES") {
    base = lines.filter((line) => lineMatches(promotion, line)).reduce((sum, line) => sum + line.lineTotal, 0);
  }

  if (base <= 0) {
    return { valid: false, amount: 0, message: "محصول واجد شرایطی برای این کد پیدا نشد.", label: null, promotion };
  }
  if (promotion.scope !== "SHIPPING" && subtotal < promotion.minSubtotal) {
    return { valid: false, amount: 0, message: "حداقل مبلغ خرید برای این کد رعایت نشده است.", label: null, promotion };
  }

  const amount = promotion.scope === "SHIPPING" ? shipping : promotionDiscount(promotion, base);
  if (amount <= 0) return { valid: false, amount: 0, message: "این کد در سبد فعلی تخفیفی ایجاد نمی‌کند.", label: null, promotion };
  return { valid: true, amount, message: null, label: promotion.title ?? promotion.code ?? promotion.internalName, promotion };
}

export function bestOrderPromotion(
  promotions: Promotion[],
  lines: PromotionLine[],
  subtotal: number,
  shipping: number,
  now = new Date(),
): { promotion: Promotion; amount: number } | null {
  const candidates = promotions
    .filter((promotion) => promotion.automatic && isPromotionLive(promotion, now))
    .filter((promotion) => promotion.scope === "ORDER" || promotion.scope === "SHIPPING")
    .filter((promotion) => subtotal >= promotion.minSubtotal)
    .filter((promotion) => promotion.maxUses === null || promotion.usedCount < promotion.maxUses)
    .map((promotion) => {
      if (promotion.scope === "SHIPPING") {
        return { promotion, amount: shipping };
      }
      const base = lines.length ? subtotal : 0;
      return { promotion, amount: promotionDiscount(promotion, base) };
    })
    .filter((candidate) => candidate.amount > 0)
    .sort((a, b) => b.promotion.priority - a.promotion.priority || b.amount - a.amount);
  return candidates[0] ?? null;
}

export async function getCouponByCode(code: string | null | undefined): Promise<Promotion | null> {
  if (!code) return null;
  return db.coupon.findUnique({ where: { code }, include: promotionInclude });
}

export async function getPromotionUsageCount(couponId: string, userId?: string | null): Promise<number> {
  if (!userId) return 0;
  return db.couponRedemption.count({ where: { couponId, userId } });
}

export function getActiveCampaigns(promotions: Promotion[], now = new Date()): Promotion[] {
  return promotions.filter((promotion) => isPromotionLive(promotion, now) && promotion.priority >= 0);
}
