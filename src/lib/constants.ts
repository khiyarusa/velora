export const SESSION_COOKIE = "azin_session";
export const CART_COOKIE = "azin_cart";
export const COUPON_COOKIE = "azin_coupon";

export const SESSION_DAYS = 30;
export const CART_DAYS = 30;

export const PROVINCES = [
  "تهران",
  "البرز",
  "اصفهان",
  "خراسان رضوی",
  "فارس",
  "آذربایجان شرقی",
  "آذربایجان غربی",
  "اردبیل",
  "بوشهر",
  "چهارمحال و بختیاری",
  "خراسان جنوبی",
  "خراسان شمالی",
  "خوزستان",
  "زنجان",
  "سمنان",
  "سیستان و بلوچستان",
  "قزوین",
  "قم",
  "کردستان",
  "کرمان",
  "کرمانشاه",
  "کهگیلویه و بویراحمد",
  "گلستان",
  "گیلان",
  "لرستان",
  "مازندران",
  "مرکزی",
  "هرمزگان",
  "همدان",
  "یزد",
  "ایلام",
] as const;

export const ORDER_STATUS_LABELS = {
  PENDING: "در انتظار بررسی",
  AWAITING_PAYMENT: "در انتظار پرداخت",
  PAID: "پرداخت‌شده",
  CONFIRMED: "تأییدشده",
  PROCESSING: "در حال آماده‌سازی",
  SHIPPED: "ارسال‌شده",
  DELIVERED: "تحویل‌شده",
  CANCELLED: "لغوشده",
  REFUNDED: "مرجوع‌شده",
} as const;

export const ORDER_STATUS_TONE = {
  PENDING: "badge",
  AWAITING_PAYMENT: "badge-warning",
  PAID: "badge-success",
  CONFIRMED: "badge-success",
  PROCESSING: "badge-success",
  SHIPPED: "badge-success",
  DELIVERED: "badge-success",
  CANCELLED: "badge-danger",
  REFUNDED: "badge",
} as const;

export const PAYMENT_STATUS_LABELS = {
  PENDING: "در انتظار پرداخت",
  PAID: "پرداخت شبیه‌سازی‌شده",
  FAILED: "ناموفق",
  REFUNDED: "بازگشت داده‌شده",
} as const;

export const SKIN_TYPE_LABELS = {
  ALL: "همهٔ پوست‌ها",
  NORMAL: "نرمال",
  DRY: "خشک",
  OILY: "چرب",
  COMBINATION: "مختلط",
  SENSITIVE: "حساس",
} as const;

export const HAIR_TYPE_LABELS = {
  ALL: "همهٔ موها",
  NORMAL: "نرمال",
  DRY: "خشک",
  OILY: "چرب",
  COLORED: "رنگ‌شده",
  CURLY: "فر",
} as const;

export const COLLECTION_KIND_LABELS = {
  CONCERN: "نیاز پوست",
  ROUTINE: "روتین",
  EDITORIAL: "ادیتوریال",
} as const;

export const SHIPPING_METHODS = {
  standard: { label: "ارسال استاندارد", days: "۳ تا ۵ روز کاری", setting: "shipping.standard" },
  express: { label: "ارسال سریع", days: "۱ تا ۲ روز کاری", setting: "shipping.express" },
} as const;

export type ShippingMethod = keyof typeof SHIPPING_METHODS;

export const DEFAULT_SETTINGS = {
  "store.name": "AZIN",
  "store.slogan": "زیبایی، هر روز تازه.",
  "store.description": "خانهٔ مراقبت پوست و زیبایی آذین؛ فرمول‌های روشن، ساده و روزانه.",
  "store.email": "hello@azin.example",
  "store.phone": "۰۲۱-۰۰۰۰۰۰۰۰",
  "store.address": "تهران",
  "store.instagram": "",
  "store.telegram": "https://t.me/Mozrd",
  "store.hours": "شنبه تا چهارشنبه، ۱۰ تا ۱۸",
  "shipping.standard": "49000",
  "shipping.express": "89000",
  "shipping.freeThreshold": "1500000",
  "shipping.standardDays": "۳ تا ۵ روز کاری",
  "shipping.expressDays": "۱ تا ۲ روز کاری",
  "tax.rate": "0",
  "currency.code": "IRT",
  "currency.label": "تومان",
  "currency.symbol": "تومان",
  "payments.simulated": "true",
  "returns.days": "7",
  "store.announcement": "ارسال رایگان برای سفارش‌های بالای ۱٬۵۰۰٬۰۰۰ تومان",
  "store.demo": "true",
  "seo.title": "آذین | مراقبت پوست، هر روز تازه.",
  "seo.description": "آذین، خانهٔ مراقبت پوست و زیبایی: سرم، مرطوب‌کننده، ضدآفتاب، مراقبت مو و آرایش با فرمول‌های روشن، ساده و قابل تکرار.",
} as const;

export const PRODUCT_STATUS_LABELS = {
  DRAFT: "پیش‌نویس",
  ACTIVE: "فعال",
  ARCHIVED: "آرشیو",
} as const;

export const PROMOTION_SCOPE_LABELS = {
  ORDER: "کل سفارش",
  PRODUCTS: "محصولات انتخابی",
  CATEGORIES: "دسته‌بندی‌ها",
  SHIPPING: "ارسال",
} as const;

export const PROMOTION_STATE_LABELS = {
  ACTIVE: "فعال",
  SCHEDULED: "زمان‌بندی‌شده",
  EXPIRED: "منقضی",
  DISABLED: "غیرفعال",
} as const;

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const PHOTO_CREDITS = [
  { title: "گل رز وحشی", author: "Ermell", license: "CC BY-SA 4.0", href: "https://commons.wikimedia.org/wiki/File:Rosa_canina_focus_stacked-20220522-RM-123334.jpg" },
  { title: "روغن رزماری", author: "formulatehealth", license: "CC BY 2.0", href: "https://commons.wikimedia.org/wiki/File:Rosemary_Oil_in_a_bottle_and_rosemary_herb.jpg" },
] as const;
