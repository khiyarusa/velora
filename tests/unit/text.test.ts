import { describe, expect, it } from "vitest";
import { discountPercent, formatToman, normalizePersian, slugify, toLatinDigits, toPersianDigits } from "@/lib/text";
import { safeNextPath } from "@/lib/utils";
import { shippingLabel } from "@/lib/orders";

describe("Persian text helpers", () => {
  it("normalises Arabic yeh and kaf", () => {
    expect(normalizePersian("سرم مرطوب‌كننده")).toBe("سرم مرطوبکننده");
  });

  it("converts Persian digits", () => {
    expect(toLatinDigits("۱۲۳۴۵۶۷۸۹۰")).toBe("1234567890");
    expect(toPersianDigits("1234567890")).toBe("۱۲۳۴۵۶۷۸۹۰");
  });

  it("makes a searchable string from punctuation and diacritics", () => {
    expect(normalizePersian("  ویتامینِ C ۱۰٪ ")).toBe("ویتامین c 10");
  });
});

describe("money display", () => {
  it("formats Toman with Persian digits", () => {
    expect(formatToman(1_480_000)).toContain("تومان");
    expect(formatToman(1_480_000)).toContain("۱");
  });

  it("calculates a discount percentage", () => {
    expect(discountPercent(80, 100)).toBe(20);
    expect(discountPercent(100, 100)).toBeNull();
    expect(discountPercent(120, 100)).toBeNull();
  });
});

describe("misc", () => {
  it("creates URL-safe slugs", () => {
    expect(slugify("Gentle Cleanser 150ml")).toBe("gentle-cleanser-150ml");
  });

  it("does not allow external redirect targets", () => {
    expect(safeNextPath("https://evil.example")).toBe("/account");
    expect(safeNextPath("//evil.example")).toBe("/account");
    expect(safeNextPath("/account/orders")).toBe("/account/orders");
  });

  it("labels shipping methods", () => {
    expect(shippingLabel("express")).toContain("سریع");
    expect(shippingLabel("unknown")).toContain("استاندارد");
  });
});
