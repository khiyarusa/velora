import { describe, expect, it } from "vitest";
import {
  calculateTotals,
  canTransition,
  couponDiscount,
  nextStatuses,
  shippingCost,
  validateCoupon,
  type CouponLike,
} from "@/lib/orders";

const config = { standardShipping: 49_000, expressShipping: 89_000, freeShippingThreshold: 1_500_000, taxRate: 0 };

function coupon(overrides: Partial<CouponLike> = {}): CouponLike {
  return {
    code: "VELORA10",
    type: "PERCENT",
    value: 10,
    minSubtotal: 800_000,
    maxUses: 100,
    usedCount: 0,
    startsAt: null,
    endsAt: null,
    isActive: true,
    ...overrides,
  };
}

describe("coupon rules", () => {
  it("applies a percentage discount", () => {
    expect(couponDiscount(1_000_000, coupon())).toBe(100_000);
  });

  it("caps a fixed discount at the subtotal", () => {
    expect(couponDiscount(50_000, coupon({ type: "FIXED", value: 200_000 }))).toBe(50_000);
  });

  it("rejects an expired coupon", () => {
    const result = validateCoupon(coupon({ endsAt: new Date("2020-01-01") }), 1_000_000);
    expect(result.valid).toBe(false);
    expect(result.message).toContain("منقضی");
  });

  it("rejects a coupon below its minimum subtotal", () => {
    expect(validateCoupon(coupon(), 500_000).valid).toBe(false);
  });

  it("rejects a coupon at its usage ceiling", () => {
    expect(validateCoupon(coupon({ usedCount: 100 }), 1_000_000).valid).toBe(false);
  });

  it("accepts a valid fixed coupon", () => {
    const result = validateCoupon(coupon({ type: "FIXED", value: 150_000 }), 2_000_000);
    expect(result).toMatchObject({ valid: true, discount: 150_000, message: null });
  });
});

describe("totals", () => {
  it("adds standard shipping below the free threshold", () => {
    const totals = calculateTotals(1_000_000, coupon(), "standard", config);
    expect(totals).toMatchObject({ subtotal: 1_000_000, discount: 100_000, shipping: 49_000, tax: 0, total: 949_000 });
  });

  it("makes standard and express shipping free above the threshold", () => {
    expect(shippingCost(1_600_000, "express", config)).toBe(0);
    expect(shippingCost(1_600_000, "standard", config)).toBe(0);
  });

  it("computes tax after discount", () => {
    const totals = calculateTotals(1_000_000, coupon(), "standard", { ...config, taxRate: 9 });
    expect(totals.tax).toBe(81_000);
    expect(totals.total).toBe(1_030_000);
  });

  it("does not apply an invalid coupon", () => {
    const totals = calculateTotals(1_000_000, coupon({ isActive: false }), "express", config);
    expect(totals.discount).toBe(0);
    expect(totals.couponCode).toBeNull();
    expect(totals.shipping).toBe(89_000);
  });
});

describe("order status transitions", () => {
  it("allows payment from awaiting payment", () => {
    expect(canTransition("AWAITING_PAYMENT", "PAID")).toBe(true);
  });

  it("does not allow shipping before processing", () => {
    expect(canTransition("AWAITING_PAYMENT", "SHIPPED")).toBe(false);
  });

  it("supports the confirmation step after payment", () => {
    expect(canTransition("PAID", "CONFIRMED")).toBe(true);
    expect(canTransition("CONFIRMED", "PROCESSING")).toBe(true);
  });

  it("does not allow leaving delivered except by refund", () => {
    expect(nextStatuses("DELIVERED")).toEqual(["REFUNDED"]);
  });

  it("treats cancelled as final", () => {
    expect(nextStatuses("CANCELLED")).toEqual([]);
  });
});
