const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Normalises Persian/Arabic text for forgiving search matching. */
export function normalizePersian(value: string): string {
  let text = value.toLowerCase().trim();
  // Arabic yeh and kaf to Persian forms.
  text = text.replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/ۀ/g, "ه");
  // Remove Arabic diacritics, tatweel and zero-width marks.
  text = text.replace(/[\u064B-\u065F\u0670\u0640\u200c\u200d\ufeff]/g, "");
  // Persian and Arabic digits to Latin digits.
  text = text.replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)));
  text = text.replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));
  // Normalise whitespace and punctuation used as separators.
  text = text.replace(/[،؛,._\-–—/\\٪%]+/g, " ");
  return text.replace(/\s+/g, " ").trim();
}

export function toLatinDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));
}

export function toPersianDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

const tomanFormatter = new Intl.NumberFormat("fa-IR");

export function formatToman(amount: number): string {
  return `${tomanFormatter.format(Math.round(amount))} تومان`;
}

export function formatNumber(amount: number): string {
  return tomanFormatter.format(amount);
}

export function formatDate(value: Date | string, withTime = false): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    ...(withTime ? { timeStyle: "short" } : {}),
  }).format(date);
}

export function formatShortDate(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("fa-IR", { month: "short", day: "numeric" }).format(date);
}

export function slugify(value: string): string {
  const base = value
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
  return base || `item-${Date.now().toString(36)}`;
}

export function truncate(value: string, length = 120): string {
  if (value.length <= length) return value;
  return `${value.slice(0, length).trimEnd()}…`;
}

export function discountPercent(price: number, compareAt?: number | null): number | null {
  if (!compareAt || compareAt <= price) return null;
  return Math.round(((compareAt - price) / compareAt) * 100);
}

export function cx(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}
