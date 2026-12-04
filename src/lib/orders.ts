import type { Coupon, DiscountType } from "@prisma/client";
import { SHIPPING_METHODS, type ShippingMethod } from "@/lib/constants";

export type CouponLike = Pick<
  Coupon,
  "code" | "type" | "value" | "minSubtotal" | "maxUses" | "usedCount" | "startsAt" | "endsAt" | "isActive"
>;

export type TotalsConfig = {
  standardShipping: number;
  expressShipping: number;
  freeShippingThreshold: number;
  taxRate: number;
};

export type Totals = {
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  couponCode: string | null;
  couponMessage: string | null;
};

export function couponDiscount(subtotal: number, coupon: Pick<CouponLike, "type" | "value"> | null): number {
  if (!coupon) return 0;
  const raw = coupon.type === ("PERCENT" as DiscountType) ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  return Math.min(subtotal, Math.max(0, raw));
}

export function validateCoupon(
  coupon: CouponLike | null,
  subtotal: number,
  now = new Date(),
): { valid: boolean; discount: number; message: string | null } {
  if (!coupon) return { valid: false, discount: 0, message: "کد تخفیف وارد نشده است." };
  if (!coupon.isActive) return { valid: false, discount: 0, message: "این کد تخفیف فعال نیست." };
  if (coupon.startsAt && coupon.startsAt > now) return { valid: false, discount: 0, message: "زمان استفاده از این کد آغاز نشده است." };
  if (coupon.endsAt && coupon.endsAt < now) return { valid: false, discount: 0, message: "این کد تخفیف منقضی شده است." };
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    return { valid: false, discount: 0, message: "ظرفیت استفاده از این کد تکمیل شده است." };
  }
  if (subtotal < coupon.minSubtotal) {
    return { valid: false, discount: 0, message: "مبلغ سفارش برای استفاده از این کد کافی نیست." };
  }
  return { valid: true, discount: couponDiscount(subtotal, coupon), message: null };
}

export function shippingCost(subtotal: number, method: ShippingMethod, config: TotalsConfig): number {
  if (subtotal <= 0) return 0;
  if (subtotal >= config.freeShippingThreshold) return 0;
  return method === "express" ? config.expressShipping : config.standardShipping;
}

export function calculateTotals(
  subtotal: number,
  coupon: CouponLike | null,
  method: ShippingMethod,
  config: TotalsConfig,
): Totals {
  const result = validateCoupon(coupon, subtotal);
  const discount = result.valid ? result.discount : 0;
  const shipping = shippingCost(subtotal, method, config);
  const tax = Math.round(((subtotal - discount) * config.taxRate) / 100);
  return {
    subtotal,
    discount,
    shipping,
    tax,
    total: Math.max(0, subtotal - discount + shipping + tax),
    couponCode: result.valid ? coupon?.code ?? null : null,
    couponMessage: result.message,
  };
}

export const ALLOWED_TRANSITIONS = {
  PENDING: ["AWAITING_PAYMENT", "PAID", "CANCELLED"],
  AWAITING_PAYMENT: ["PAID", "CANCELLED"],
  PAID: ["CONFIRMED", "PROCESSING", "SHIPPED", "CANCELLED", "REFUNDED"],
  CONFIRMED: ["PROCESSING", "SHIPPED", "CANCELLED", "REFUNDED"],
  PROCESSING: ["SHIPPED", "CANCELLED", "REFUNDED"],
  SHIPPED: ["DELIVERED", "REFUNDED"],
  DELIVERED: ["REFUNDED"],
  CANCELLED: [],
  REFUNDED: [],
} as const;

export type OrderStatusValue = keyof typeof ALLOWED_TRANSITIONS;

export function canTransition(from: OrderStatusValue, to: OrderStatusValue): boolean {
  return (ALLOWED_TRANSITIONS[from] as readonly string[]).includes(to);
}

export function nextStatuses(from: OrderStatusValue): OrderStatusValue[] {
  return [...ALLOWED_TRANSITIONS[from]] as OrderStatusValue[];
}

export function shippingLabel(method: string): string {
  return SHIPPING_METHODS[method as ShippingMethod]?.label ?? "ارسال استاندارد";
}
