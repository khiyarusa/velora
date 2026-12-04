import { describe, expect, it } from "vitest";
import {
  bestOrderPromotion,
  evaluateCoupon,
  priceVariant,
  promotionDiscount,
  promotionState,
  type Promotion,
  type PromotionLine,
} from "@/lib/promotions";

function promotion(overrides: Partial<Record<string, unknown>> = {}): Promotion {
  return {
    id: "promo-1",
    code: null,
    internalName: "campaign",
    title: "کمپین آزمایشی",
    description: null,
    message: null,
    bannerImage: null,
    type: "PERCENT",
    scope: "PRODUCTS",
    automatic: true,
    priority: 0,
    stackable: true,
    value: 10,
    minSubtotal: 0,
    maxDiscount: null,
    maxUses: null,
    usedCount: 0,
    perUserLimit: null,
    startsAt: null,
    endsAt: null,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    targetProducts: [],
    targetCategories: [],
    excludedProducts: [],
    excludedCategories: [],
    ...overrides,
  } as unknown as Promotion;
}

const product = { id: "p1", categoryId: "c1", compareAtPrice: null };
const line: PromotionLine = {
  productId: "p1",
  categoryId: "c1",
  unitPrice: 900,
  originalUnitPrice: 1000,
  quantity: 1,
  lineTotal: 900,
  promotionId: "promo-1",
  promotionTitle: "کمپین آزمایشی",
};

describe("promotion pricing", () => {
  it("applies a targeted percentage to a product", () => {
    const promo = promotion({ targetProducts: [{ productId: "p1" }] });
    const result = priceVariant(product, { price: 1000, compareAtPrice: null }, [promo]);
    expect(result.price).toBe(900);
    expect(result.originalPrice).toBe(1000);
    expect(result.promotion?.percent).toBe(10);
  });

  it("caps a promotion at maxDiscount", () => {
    const promo = promotion({ targetProducts: [{ productId: "p1" }], maxDiscount: 50 });
    const result = priceVariant(product, { price: 1000, compareAtPrice: null }, [promo]);
    expect(result.price).toBe(950);
  });

  it("does not apply an excluded product", () => {
    const promo = promotion({ targetProducts: [{ productId: "p1" }], excludedProducts: [{ productId: "p1" }] });
    expect(priceVariant(product, { price: 1000, compareAtPrice: null }, [promo]).price).toBe(1000);
  });

  it("applies a category promotion", () => {
    const promo = promotion({ scope: "CATEGORIES", targetCategories: [{ categoryId: "c1" }], value: 20 });
    expect(priceVariant(product, { price: 1000, compareAtPrice: null }, [promo]).price).toBe(800);
  });
});

describe("coupon and campaign evaluation", () => {
  it("rejects an expired promotion", () => {
    const promo = promotion({ code: "OLD", automatic: false, endsAt: new Date("2020-01-01") });
    expect(promotionState(promo)).toBe("EXPIRED");
    expect(evaluateCoupon(promo, [line], 900, 49_000).valid).toBe(false);
  });

  it("applies an order coupon after the automatic product price", () => {
    const coupon = promotion({ code: "TEN", automatic: false, scope: "ORDER", value: 10, targetProducts: [] });
    const result = evaluateCoupon(coupon, [line], 900, 49_000);
    expect(result.valid).toBe(true);
    expect(result.amount).toBe(90);
  });

  it("waives shipping with a shipping coupon", () => {
    const coupon = promotion({ code: "SHIP", automatic: false, scope: "SHIPPING", targetProducts: [] });
    expect(evaluateCoupon(coupon, [line], 900, 49_000).amount).toBe(49_000);
  });

  it("blocks a non-stackable coupon on a discounted line", () => {
    const coupon = promotion({ code: "NO-STACK", automatic: false, scope: "ORDER", stackable: false, targetProducts: [] });
    expect(evaluateCoupon(coupon, [line], 900, 0).valid).toBe(false);
  });

  it("selects the highest-priority automatic order promotion", () => {
    const low = promotion({ id: "low", scope: "ORDER", automatic: true, priority: 1, value: 5 });
    const high = promotion({ id: "high", scope: "ORDER", automatic: true, priority: 9, value: 10 });
    const result = bestOrderPromotion([low, high], [line], 900, 0);
    expect(result?.promotion.id).toBe("high");
  });

  it("calculates fixed and percentage discounts safely", () => {
    expect(promotionDiscount(promotion({ value: 10 }), 1000)).toBe(100);
    expect(promotionDiscount(promotion({ type: "FIXED", value: 5000 }), 900)).toBe(900);
  });
});
