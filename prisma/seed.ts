import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { normalizePersian } from "../src/lib/text";

const prisma = new PrismaClient();

const IS_PRODUCTION = process.env.NODE_ENV === "production";
const DEMO_PASSWORD = process.env.ADMIN_PASSWORD || (IS_PRODUCTION ? "" : "Azin@1404");
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@azin.ir";

type VariantSeed = {
  name: string;
  price?: number;
  compareAtPrice?: number | null;
  stock: number;
};

type ProductSeed = {
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  howToUse: string;
  ingredientsText: string;
  warnings: string;
  manufacturer: string;
  countryOfOrigin: string;
  category: string;
  brand: string;
  basePrice: number;
  compareAtPrice?: number;
  skinTypes: Array<"ALL" | "NORMAL" | "DRY" | "OILY" | "COMBINATION" | "SENSITIVE">;
  hairTypes: Array<"ALL" | "NORMAL" | "DRY" | "OILY" | "COLORED" | "CURLY">;
  purposes: string[];
  collections: string[];
  featured?: boolean;
  variants: VariantSeed[];
  ingredients: Array<{ name: string; note?: string }>;
  attributes: Array<{ label: string; value: string }>;
  seoDescription: string;
};

const products: ProductSeed[] = [
  {
    slug: "serum-vitamin-c",
    name: "سرم روشن‌کننده ویتامین C",
    subtitle: "سرم سبک با ویتامین C پایدار، برای یکدست‌شدن ظاهر رنگ پوست",
    description:
      "یک سرم روزانه با بافت آبی و جذب سریع که برای پوست‌های کم‌رنگ و خسته طراحی شده است. ترکیب ویتامین C پایدار با فرولیک اسید و هیالورونیک اسید، ظاهر پوست را شفاف‌تر نشان می‌دهد و در عین حال رطوبت آن را حفظ می‌کند.",
    howToUse:
      "صبح‌ها پس از شست‌وشوی صورت، سه تا چهار قطره روی پوست خشک بزنید و سپس مرطوب‌کننده و ضدآفتاب استفاده کنید. برای شروع، هفته‌ای دو بار و سپس هر روز صبح.",
    ingredientsText:
      "Aqua, Ascorbyl Glucoside, Propanediol, Glycerin, Ferulic Acid, Sodium Hyaluronate, Panthenol, Tocopherol, Xanthan Gum",
    warnings:
      "فقط برای استفادهٔ خارجی. از تماس با چشم پرهیز کنید. در صورت حساسیت، مصرف را متوقف کنید. در جای خشک و خنک و دور از نور مستقیم نگهداری شود.",
    manufacturer: "آزمایشگاه آذین",
    countryOfOrigin: "ایران",
    category: "skincare",
    brand: "azin-lab",
    basePrice: 1_480_000,
    compareAtPrice: 1_780_000,
    skinTypes: ["NORMAL", "DRY", "COMBINATION"],
    hairTypes: ["ALL"],
    purposes: ["روشن‌کنندگی", "آنتی‌اکسیدان", "آبرسانی"],
    collections: ["daily-routine", "brightening", "dry-skin"],
    featured: true,
    variants: [{ name: "۳۰ میلی‌لیتر", stock: 34 }],
    ingredients: [
      { name: "ویتامین C پایدار", note: "۱۰٪" },
      { name: "فرولیک اسید", note: "آنتی‌اکسیدان گیاهی" },
      { name: "هیالورونیک اسید", note: "آبرسانی" },
    ],
    attributes: [
      { label: "بافت", value: "سرم آبی سبک" },
      { label: "pH", value: "۵٫۵ تا ۶" },
      { label: "زمان استفاده", value: "صبح" },
      { label: "فرمت", value: "قطره‌چکان شیشه‌ای" },
    ],
    seoDescription: "سرم ویتامین C آذین با فرولیک اسید و هیالورونیک اسید برای روشن‌تر شدن ظاهر پوست و آبرسانی روزانه.",
  },
  {
    slug: "serum-niacinamide",
    name: "سرم تعادل‌بخش نیاسین‌آمید",
    subtitle: "برای پوست‌های چرب و مختلط، با زینک PCA و بافت بدون چربی",
    description:
      "سرمی با نیاسین‌آمید ۱۰٪ و زینک PCA که به تعادل ظاهر چربی پوست کمک می‌کند. بافت آبکی آن بدون چربی است و زیر مرطوب‌کننده یا آرایش به‌خوبی می‌نشیند.",
    howToUse:
      "صبح و شب، سه قطره روی پوست تمیز بزنید. اگر پوست‌تان حساس است، ابتدا یک شب در میان استفاده کنید.",
    ingredientsText:
      "Aqua, Niacinamide, Zinc PCA, Glycerin, Butylene Glycol, Sodium Hyaluronate, Allantoin, Panthenol",
    warnings:
      "در صورت استفادهٔ هم‌زمان با محصولات لایه‌بردار، فاصلهٔ زمانی را رعایت کنید. فقط مصرف خارجی دارد.",
    manufacturer: "آزمایشگاه آذین",
    countryOfOrigin: "ایران",
    category: "skincare",
    brand: "azin-lab",
    basePrice: 1_180_000,
    skinTypes: ["OILY", "COMBINATION", "NORMAL"],
    hairTypes: ["ALL"],
    purposes: ["تعادل چربی", "کوچک‌کردن ظاهر منافذ"],
    collections: ["daily-routine", "oily-skin"],
    featured: true,
    variants: [{ name: "۳۰ میلی‌لیتر", stock: 41 }],
    ingredients: [
      { name: "نیاسین‌آمید", note: "۱۰٪" },
      { name: "زینک PCA", note: "۱٪" },
      { name: "آلانتوئین", note: "آرام‌کننده" },
    ],
    attributes: [
      { label: "بافت", value: "سرم آبکی" },
      { label: "pH", value: "۵ تا ۵٫۵" },
      { label: "زمان استفاده", value: "صبح و شب" },
      { label: "فرمت", value: "قطره‌چکان شیشه‌ای" },
    ],
    seoDescription: "سرم نیاسین‌آمید آذین با زینک PCA برای پوست چرب و مختلط؛ کمک به تعادل چربی و ظاهر منافذ.",
  },
  {
    slug: "cream-ceramide",
    name: "کرم آبرسان سرامید",
    subtitle: "کرم غنی و آرام برای پوست خشک و حساس",
    description:
      "کرمی با سرامید NP، اسکوالان و پانتول که سد رطوبتی پوست را تقویت می‌کند و احساس خشکی را کاهش می‌دهد. بافت آن مخملی است اما سنگین نمی‌نشیند.",
    howToUse:
      "صبح و شب، به مقدار یک نخود روی صورت و گردن بزنید. روی پوست کمی مرطوب بهتر پخش می‌شود.",
    ingredientsText:
      "Aqua, Glycerin, Squalane, Ceramide NP, Cetearyl Alcohol, Panthenol, Sodium Hyaluronate, Allantoin, Tocopherol",
    warnings:
      "در یخچال نگهداری نکنید. از تماس با چشم پرهیز کنید. در صورت حساسیت مصرف را متوقف کنید.",
    manufacturer: "آزمایشگاه آذین",
    countryOfOrigin: "ایران",
    category: "skincare",
    brand: "azin-botanica",
    basePrice: 1_650_000,
    skinTypes: ["DRY", "SENSITIVE", "NORMAL"],
    hairTypes: ["ALL"],
    purposes: ["آبرسانی", "تقویت سد پوستی", "آرامش"],
    collections: ["daily-routine", "dry-skin", "sensitive-skin", "moisturizing"],
    featured: true,
    variants: [{ name: "۵۰ میلی‌لیتر", stock: 28 }],
    ingredients: [
      { name: "سرامید NP", note: "تقویت سد رطوبتی" },
      { name: "اسکوالان گیاهی", note: "۵٪" },
      { name: "پانتول", note: "آرام‌کننده" },
    ],
    attributes: [
      { label: "بافت", value: "کرم مخملی" },
      { label: "زمان استفاده", value: "صبح و شب" },
      { label: "فرمت", value: "جار شیشه‌ای" },
      { label: "بدون عطر", value: "بله" },
    ],
    seoDescription: "کرم سرامید آذین برای پوست خشک و حساس؛ آبرسانی عمیق و تقویت سد طبیعی پوست.",
  },
  {
    slug: "gel-moisturizer",
    name: "ژل مرطوب‌کننده چای سبز",
    subtitle: "آبرسانی سبک برای پوست چرب و مختلط",
    description:
      "ژلی خنک با هیالورونیک اسید و عصارهٔ چای سبز که بدون احساس چربی، رطوبت پوست را تأمین می‌کند. مناسب پوست‌هایی که از کرم‌های سنگین اجتناب می‌کنند.",
    howToUse: "صبح و شب روی پوست تمیز و کمی مرطوب بزنید. می‌توانید روی سرم نیاسین‌آمید استفاده کنید.",
    ingredientsText:
      "Aqua, Glycerin, Sodium Hyaluronate, Camellia Sinensis Leaf Extract, Panthenol, Allantoin, Carbomer",
    warnings: "فقط مصرف خارجی. دور از دسترس کودکان نگهداری شود.",
    manufacturer: "آزمایشگاه آذین",
    countryOfOrigin: "ایران",
    category: "skincare",
    brand: "azin-botanica",
    basePrice: 980_000,
    skinTypes: ["OILY", "COMBINATION"],
    hairTypes: ["ALL"],
    purposes: ["آبرسانی سبک", "آرامش"],
    collections: ["daily-routine", "oily-skin", "moisturizing"],
    variants: [{ name: "۵۰ میلی‌لیتر", stock: 46 }],
    ingredients: [
      { name: "عصارهٔ چای سبز", note: "آنتی‌اکسیدان" },
      { name: "هیالورونیک اسید", note: "آبرسانی" },
      { name: "پانتول", note: "آرام‌کننده" },
    ],
    attributes: [
      { label: "بافت", value: "ژل سبک" },
      { label: "زمان استفاده", value: "صبح و شب" },
      { label: "فرمت", value: "پمپ شیشه‌ای" },
      { label: "بدون چربی", value: "بله" },
    ],
    seoDescription: "ژل مرطوب‌کننده چای سبز آذین؛ آبرسانی سبک و غیرچرب برای پوست چرب و مختلط.",
  },
  {
    slug: "cleanser",
    name: "فوم شوینده ملایم",
    subtitle: "پاک‌سازی روزانه بدون خشکی، با سورفکتانت‌های آمینواسیدی",
    description:
      "فومی نرم با pH متعادل که آلودگی و چربی اضافه را بدون برهم‌زدن احساس راحتی پوست پاک می‌کند. برای استفادهٔ روزانه و همهٔ انواع پوست مناسب است.",
    howToUse: "صبح و شب، یک پمپ را با آب خیس کنید و روی پوست ماساژ دهید، سپس کامل بشویید.",
    ingredientsText:
      "Aqua, Sodium Cocoyl Glycinate, Glycerin, Cocamidopropyl Betaine, Panthenol, Allantoin, Sodium Chloride",
    warnings: "از تماس مستقیم با چشم پرهیز کنید. در صورت تماس، با آب فراوان بشویید.",
    manufacturer: "آزمایشگاه آذین",
    countryOfOrigin: "ایران",
    category: "skincare",
    brand: "azin",
    basePrice: 720_000,
    skinTypes: ["ALL", "SENSITIVE", "NORMAL", "DRY", "OILY", "COMBINATION"],
    hairTypes: ["ALL"],
    purposes: ["پاک‌سازی", "آرامش"],
    collections: ["daily-routine", "cleansing", "sensitive-skin"],
    variants: [{ name: "۱۵۰ میلی‌لیتر", stock: 62 }],
    ingredients: [
      { name: "سورفکتانت آمینواسیدی", note: "پاک‌سازی ملایم" },
      { name: "گلیسیرین", note: "حفظ رطوبت" },
      { name: "پانتول", note: "آرام‌کننده" },
    ],
    attributes: [
      { label: "بافت", value: "فوم" },
      { label: "pH", value: "۵٫۵" },
      { label: "زمان استفاده", value: "صبح و شب" },
      { label: "فرمت", value: "پمپ" },
    ],
    seoDescription: "فوم شوینده ملایم آذین با سورفکتانت آمینواسیدی؛ پاک‌سازی روزانهٔ پوست بدون خشکی.",
  },
  {
    slug: "cleansing-oil",
    name: "روغن پاک‌کننده صورت",
    subtitle: "برای برداشتن ضدآفتاب و آرایش، بدون باقی‌ماندن حس چربی",
    description:
      "ترکیبی از روغن آفتابگردان، اسکوالان زیتون و ویتامین E که آرایش و ضدآفتاب را حل می‌کند و با آب به امولسیون شیری تبدیل می‌شود.",
    howToUse:
      "روی پوست خشک ماساژ دهید، سپس کمی آب اضافه کنید تا شیره شود و کامل بشویید. می‌توانید با فوم شوینده ادامه دهید.",
    ingredientsText:
      "Helianthus Annuus Seed Oil, Squalane, Polyglyceryl-4 Oleate, Tocopherol, Lavandula Angustifolia Oil",
    warnings: "از تماس با چشم پرهیز کنید. حاوی اسانس طبیعی است؛ برای پوست حساس ابتدا تست کنید.",
    manufacturer: "آزمایشگاه آذین",
    countryOfOrigin: "ایران",
    category: "skincare",
    brand: "azin-botanica",
    basePrice: 890_000,
    skinTypes: ["ALL", "DRY", "SENSITIVE", "NORMAL", "OILY", "COMBINATION"],
    hairTypes: ["ALL"],
    purposes: ["پاک‌سازی", "حذف ضدآفتاب"],
    collections: ["cleansing", "daily-routine", "dry-skin"],
    variants: [{ name: "۱۰۰ میلی‌لیتر", stock: 37 }],
    ingredients: [
      { name: "روغن آفتابگردان", note: "پاک‌کنندهٔ ملایم" },
      { name: "اسکوالان زیتون", note: "گیاهی" },
      { name: "ویتامین E", note: "آنتی‌اکسیدان" },
    ],
    attributes: [
      { label: "بافت", value: "روغن سبک" },
      { label: "زمان استفاده", value: "شب" },
      { label: "فرمت", value: "پمپ شیشه‌ای" },
      { label: "امولسیون با آب", value: "بله" },
    ],
    seoDescription: "روغن پاک‌کنندهٔ آذین برای حذف آرایش و ضدآفتاب؛ بافت سبک و امولسیون‌شونده با آب.",
  },
  {
    slug: "toner",
    name: "تونر آبرسان گل رز",
    subtitle: "لایهٔ اول رطوبت، بدون الکل",
    description:
      "تونری بدون الکل با پانتول، هیالورونیک اسید و عصارهٔ گل رز که پوست را برای مرطوب‌کننده آماده می‌کند و احساس طراوت می‌بخشد.",
    howToUse: "پس از شست‌وشو، مقداری در کف دست بریزید و روی پوست مرطوب بزنید. نیازی به پد پنبه نیست.",
    ingredientsText:
      "Aqua, Rosa Damascena Flower Water, Glycerin, Panthenol, Sodium Hyaluronate, Allantoin, Sodium PCA",
    warnings: "فقط مصرف خارجی. از نگهداری در برابر نور مستقیم پرهیز کنید.",
    manufacturer: "آزمایشگاه آذین",
    countryOfOrigin: "ایران",
    category: "skincare",
    brand: "azin",
    basePrice: 640_000,
    skinTypes: ["DRY", "SENSITIVE", "NORMAL", "COMBINATION"],
    hairTypes: ["ALL"],
    purposes: ["آبرسانی", "آماده‌سازی پوست"],
    collections: ["daily-routine", "moisturizing", "sensitive-skin"],
    variants: [{ name: "۲۰۰ میلی‌لیتر", stock: 53 }],
    ingredients: [
      { name: "عرق گل محمدی", note: "آرام‌کننده" },
      { name: "هیالورونیک اسید", note: "آبرسانی" },
      { name: "پانتول", note: "آرام‌کننده" },
    ],
    attributes: [
      { label: "بافت", value: "مایع سبک" },
      { label: "بدون الکل", value: "بله" },
      { label: "زمان استفاده", value: "صبح و شب" },
      { label: "فرمت", value: "بطری شیشه‌ای" },
    ],
    seoDescription: "تونر آبرسان گل رز آذین، بدون الکل، با هیالورونیک اسید و پانتول برای آماده‌سازی پوست.",
  },
  {
    slug: "sunscreen",
    name: "ضدآفتاب مینرال SPF 50",
    subtitle: "محافظت روزانه با فیلتر معدنی و پردهٔ مات",
    description:
      "ضدآفتابی با اکسید روی معدنی که بدون سفیدی شدید روی پوست می‌نشیند و پرده‌ای مات و طبیعی ایجاد می‌کند. برای استفادهٔ روزانه و زیر آرایش مناسب است.",
    howToUse:
      "صبح‌ها به مقدار کافی روی صورت و گردن بزنید و در صورت قرار گرفتن طولانی در آفتاب هر دو ساعت تجدید کنید.",
    ingredientsText:
      "Aqua, Zinc Oxide, Isoamyl Laurate, Glycerin, Niacinamide, Silica, Tocopherol, Bisabolol",
    warnings:
      "این محصول جایگزین پوشش فیزیکی در برابر آفتاب نیست. از قرار گرفتن طولانی در آفتاب پرهیز کنید. دور از چشم نگه دارید.",
    manufacturer: "آزمایشگاه آذین",
    countryOfOrigin: "ایران",
    category: "skincare",
    brand: "azin-lab",
    basePrice: 1_290_000,
    compareAtPrice: 1_450_000,
    skinTypes: ["ALL", "SENSITIVE", "OILY", "COMBINATION", "DRY", "NORMAL"],
    hairTypes: ["ALL"],
    purposes: ["محافظت از آفتاب", "ضدآفتاب روزانه"],
    collections: ["daily-routine", "sun-care", "sensitive-skin"],
    featured: true,
    variants: [
      { name: "۵۰ میلی‌لیتر", stock: 44 },
      { name: "۱۰۰ میلی‌لیتر", price: 2_090_000, stock: 18 },
    ],
    ingredients: [
      { name: "اکسید روی", note: "فیلتر معدنی" },
      { name: "نیاسین‌آمید", note: "مراقبت" },
      { name: "بیزابولول", note: "آرام‌کننده" },
    ],
    attributes: [
      { label: "SPF", value: "۵۰" },
      { label: "نوع فیلتر", value: "معدنی" },
      { label: "پرده", value: "مات طبیعی" },
      { label: "فرمت", value: "تیوب" },
    ],
    seoDescription: "ضدآفتاب مینرال SPF 50 آذین با اکسید روی؛ محافظت روزانه با پردهٔ مات و مناسب پوست حساس.",
  },
  {
    slug: "clay-mask",
    name: "ماسک خاک رس پاک‌کننده",
    subtitle: "ماسک هفتگی برای پوست چرب و مختلط",
    description:
      "ماسکی با کائولن و خاک رس سبز که چربی اضافه و آلودگی سطح پوست را جذب می‌کند. بافت خامه‌ای آن خشک نمی‌شود و پس از شست‌وشو پوست را نرم نگه می‌دارد.",
    howToUse: "هفته‌ای یک یا دو بار، لایهٔ نازک روی پوست تمیز بزنید و پس از ۸ تا ۱۰ دقیقه بشویید.",
    ingredientsText:
      "Kaolin, Aqua, Montmorillonite, Glycerin, Salix Nigra Bark Extract, Zinc PCA, Panthenol",
    warnings: "روی پوست زخم یا تحریک‌شده استفاده نکنید. در صورت احساس سوزش، فوراً بشویید.",
    manufacturer: "آزمایشگاه آذین",
    countryOfOrigin: "ایران",
    category: "skincare",
    brand: "azin-botanica",
    basePrice: 760_000,
    skinTypes: ["OILY", "COMBINATION"],
    hairTypes: ["ALL"],
    purposes: ["پاک‌سازی", "کنترل چربی"],
    collections: ["oily-skin", "cleansing"],
    variants: [{ name: "۷۵ میلی‌لیتر", stock: 31 }],
    ingredients: [
      { name: "کائولن", note: "خاک رس سفید" },
      { name: "خاک رس سبز", note: "جذب چربی" },
      { name: "عصارهٔ پوست بید", note: "پاک‌سازی ملایم" },
    ],
    attributes: [
      { label: "بافت", value: "خامه‌ای" },
      { label: "زمان ماندن", value: "۸ تا ۱۰ دقیقه" },
      { label: "دفعات استفاده", value: "هفته‌ای ۱ تا ۲ بار" },
      { label: "فرمت", value: "جار سرامیکی" },
    ],
    seoDescription: "ماسک خاک رس آذین با کائولن و خاک رس سبز برای پوست چرب و مختلط؛ پاک‌سازی هفتگی ملایم.",
  },
  {
    slug: "eye-cream",
    name: "کرم دور چشم کافئین",
    subtitle: "بافت سبک برای ناحیهٔ دور چشم",
    description:
      "کرمی سبک با کافئین، پپتیدها و اسکوالان که پوست نازک دور چشم را آبرسانی می‌کند و ظاهر خستگی را کمتر نشان می‌دهد. بدون عطر و مناسب استفادهٔ روزانه.",
    howToUse: "صبح و شب، مقدار کمی را با انگشت حلقه دور چشم بزنید. از کشیدن پوست پرهیز کنید.",
    ingredientsText:
      "Aqua, Glycerin, Squalane, Caffeine, Palmitoyl Tripeptide-1, Niacinamide, Panthenol, Sodium Hyaluronate",
    warnings: "فقط مصرف خارجی. از تماس با داخل چشم پرهیز کنید. برای پوست حساس بدون عطر فرمول شده است.",
    manufacturer: "آزمایشگاه آذین",
    countryOfOrigin: "ایران",
    category: "skincare",
    brand: "azin-lab",
    basePrice: 1_240_000,
    skinTypes: ["ALL", "DRY", "SENSITIVE", "NORMAL"],
    hairTypes: ["ALL"],
    purposes: ["آبرسانی", "مراقبت دور چشم"],
    collections: ["daily-routine", "moisturizing", "sensitive-skin"],
    variants: [{ name: "۱۵ میلی‌لیتر", stock: 26 }],
    ingredients: [
      { name: "کافئین", note: "۱٪" },
      { name: "پپتید", note: "Palmitoyl Tripeptide-1" },
      { name: "اسکوالان", note: "گیاهی" },
    ],
    attributes: [
      { label: "بافت", value: "کرم سبک" },
      { label: "بدون عطر", value: "بله" },
      { label: "زمان استفاده", value: "صبح و شب" },
      { label: "فرمت", value: "جار کوچک" },
    ],
    seoDescription: "کرم دور چشم کافئین آذین با پپتید و اسکوالان؛ آبرسانی سبک و بدون عطر برای ناحیهٔ دور چشم.",
  },
  {
    slug: "facial-oil",
    name: "روغن صورت گل رز",
    subtitle: "روغن شبانه با رز هیپ، جوجوبا و ویتامین E",
    description:
      "روغنی گرم و سبک که شب‌ها روی پوست خشک یا کم‌آب استفاده می‌شود. ترکیب رز هیپ، جوجوبا و ویتامین E پوست را نرم می‌کند و درخشش طبیعی می‌بخشد.",
    howToUse: "شب‌ها پس از مرطوب‌کننده، دو تا سه قطره را بین کف دست پخش کنید و روی صورت بزنید.",
    ingredientsText:
      "Rosa Canina Fruit Oil, Simmondsia Chinensis Seed Oil, Squalane, Tocopherol, Rosa Damascena Flower Oil",
    warnings: "حاوی اسانس گل رز است. برای پوست حساس ابتدا تست کنید. فقط مصرف خارجی.",
    manufacturer: "آزمایشگاه آذین",
    countryOfOrigin: "ایران",
    category: "skincare",
    brand: "azin-botanica",
    basePrice: 1_560_000,
    skinTypes: ["DRY", "SENSITIVE", "NORMAL"],
    hairTypes: ["ALL"],
    purposes: ["تغذیه", "آبرسانی", "درخشش"],
    collections: ["dry-skin", "sensitive-skin", "moisturizing"],
    featured: true,
    variants: [{ name: "۳۰ میلی‌لیتر", stock: 22 }],
    ingredients: [
      { name: "روغن رز هیپ", note: "گیاهی" },
      { name: "جوجوبا", note: "سبک و جذب‌شونده" },
      { name: "ویتامین E", note: "آنتی‌اکسیدان" },
    ],
    attributes: [
      { label: "بافت", value: "روغن خشک" },
      { label: "زمان استفاده", value: "شب" },
      { label: "فرمت", value: "قطره‌چکان شیشه‌ای" },
      { label: "منبع گیاهی", value: "بله" },
    ],
    seoDescription: "روغن صورت گل رز آذین با رز هیپ و جوجوبا؛ تغذیهٔ شبانه برای پوست خشک و کم‌آب.",
  },
  {
    slug: "micellar",
    name: "آب میسلار پاک‌کننده",
    subtitle: "پاک‌سازی سریع و ملایم برای روزهای شلوغ",
    description:
      "آب میسلار بدون الکل که آرایش سبک و آلودگی را با یک پد پنبه پاک می‌کند. برای پوست‌های حساس نیز مناسب است و نیاز به شست‌وشوی دوباره ندارد.",
    howToUse: "پد پنبه را آغشته کنید و به‌آرامی روی صورت بکشید. برای آرایش غلیظ، ابتدا روغن پاک‌کننده استفاده کنید.",
    ingredientsText:
      "Aqua, Poloxamer 184, Glycerin, Panthenol, Allantoin, Sodium Hyaluronate, Disodium EDTA",
    warnings: "از تماس با چشم پرهیز کنید. پس از استفاده درب را محکم ببندید.",
    manufacturer: "آزمایشگاه آذین",
    countryOfOrigin: "ایران",
    category: "skincare",
    brand: "azin",
    basePrice: 590_000,
    skinTypes: ["ALL", "SENSITIVE", "NORMAL", "DRY", "OILY", "COMBINATION"],
    hairTypes: ["ALL"],
    purposes: ["پاک‌سازی", "حذف آرایش سبک"],
    collections: ["cleansing", "daily-routine", "sensitive-skin"],
    variants: [{ name: "۲۰۰ میلی‌لیتر", stock: 58 }],
    ingredients: [
      { name: "میسل", note: "پاک‌کنندهٔ ملایم" },
      { name: "پانتول", note: "آرام‌کننده" },
      { name: "هیالورونیک اسید", note: "آبرسانی" },
    ],
    attributes: [
      { label: "بدون الکل", value: "بله" },
      { label: "نیاز به شست‌وشو", value: "خیر" },
      { label: "زمان استفاده", value: "هر زمان" },
      { label: "فرمت", value: "بطری" },
    ],
    seoDescription: "آب میسلار آذین، بدون الکل و مناسب پوست حساس؛ پاک‌سازی سریع آرایش سبک و آلودگی روزانه.",
  },
  {
    slug: "shampoo",
    name: "شامپو تقویت‌کننده مو",
    subtitle: "شویندهٔ ملایم برای مو و پوست سر",
    description:
      "شامپویی با سورفکتانت‌های ملایم و پانتول که مو را بدون خشکی پاک می‌کند. مناسب استفادهٔ روزانه و پوست سر حساس.",
    howToUse: "موها را خیس کنید، مقدار مناسب را روی پوست سر ماساژ دهید و کامل بشویید. در صورت نیاز تکرار کنید.",
    ingredientsText:
      "Aqua, Sodium Cocoyl Isethionate, Cocamidopropyl Betaine, Glycerin, Panthenol, Hydrolyzed Wheat Protein, Citric Acid",
    warnings: "از تماس با چشم پرهیز کنید. در صورت تماس با آب فراوان بشویید.",
    manufacturer: "آزمایشگاه آذین",
    countryOfOrigin: "ایران",
    category: "hair",
    brand: "azin",
    basePrice: 780_000,
    skinTypes: ["ALL"],
    hairTypes: ["ALL", "NORMAL", "DRY", "OILY", "COLORED", "CURLY"],
    purposes: ["پاک‌سازی مو", "تقویت"],
    collections: ["hair-care", "daily-routine"],
    variants: [
      { name: "۲۵۰ میلی‌لیتر", stock: 48 },
      { name: "۵۰۰ میلی‌لیتر", price: 1_290_000, stock: 20 },
    ],
    ingredients: [
      { name: "سورفکتانت ملایم", note: "پاک‌سازی" },
      { name: "پانتول", note: "آرام‌کننده" },
      { name: "پروتئین گندم", note: "تقویت ظاهر مو" },
    ],
    attributes: [
      { label: "نوع مو", value: "همهٔ انواع" },
      { label: "بافت", value: "ژل شفاف" },
      { label: "فرمت", value: "بطری پمپی" },
      { label: "بدون سولفات", value: "بله" },
    ],
    seoDescription: "شامپو تقویت‌کنندهٔ آذین با سورفکتانت ملایم و پانتول؛ مناسب استفادهٔ روزانه و پوست سر حساس.",
  },
  {
    slug: "conditioner",
    name: "نرم‌کننده ابریشمی مو",
    subtitle: "برای موهای خشک و رنگ‌شده",
    description:
      "نرم‌کننده‌ای با کرهٔ شی و کراتین هیدرولیزه که گره مو را باز می‌کند و درخشش طبیعی می‌بخشد. بدون سنگین‌کردن مو.",
    howToUse: "پس از شامپو، از میانهٔ مو تا نوک بزنید و پس از دو دقیقه بشویید. روی پوست سر استفاده نکنید.",
    ingredientsText:
      "Aqua, Cetearyl Alcohol, Behentrimonium Methosulfate, Butyrospermum Parkii Butter, Hydrolyzed Keratin, Panthenol, Tocopherol",
    warnings: "فقط مصرف خارجی. از تماس با چشم پرهیز کنید.",
    manufacturer: "آزمایشگاه آذین",
    countryOfOrigin: "ایران",
    category: "hair",
    brand: "azin-botanica",
    basePrice: 820_000,
    skinTypes: ["ALL"],
    hairTypes: ["DRY", "COLORED", "NORMAL", "CURLY"],
    purposes: ["نرمی", "درخشش", "باز کردن گره"],
    collections: ["hair-care"],
    variants: [{ name: "۲۵۰ میلی‌لیتر", stock: 39 }],
    ingredients: [
      { name: "کرهٔ شی", note: "تغذیه" },
      { name: "کراتین هیدرولیزه", note: "مراقبت" },
      { name: "پانتول", note: "آرام‌کننده" },
    ],
    attributes: [
      { label: "نوع مو", value: "خشک و رنگ‌شده" },
      { label: "بافت", value: "کرمی" },
      { label: "فرمت", value: "تیوب" },
      { label: "بدون سولفات", value: "بله" },
    ],
    seoDescription: "نرم‌کنندهٔ مو آذین با کرهٔ شی و کراتین؛ مناسب موهای خشک و رنگ‌شده برای نرمی و درخشش.",
  },
  {
    slug: "hair-mask",
    name: "ماسک مو کراتین و آرگان",
    subtitle: "مراقبت هفتگی برای موهای خشک و آسیب‌دیده",
    description:
      "ماسکی غنی با آرگان، کراتین و کرهٔ شی که مو را نرم می‌کند و ظاهر موخوره را کمتر نشان می‌دهد. مناسب موهای رنگ‌شده و فر.",
    howToUse: "هفته‌ای یک بار روی موهای مرطوب از میانه تا نوک بزنید و پس از ۱۰ دقیقه بشویید.",
    ingredientsText:
      "Aqua, Cetearyl Alcohol, Argania Spinosa Kernel Oil, Butyrospermum Parkii Butter, Hydrolyzed Keratin, Panthenol, Glycerin",
    warnings: "از تماس با چشم پرهیز کنید. روی پوست سر حساس استفاده نکنید.",
    manufacturer: "آزمایشگاه آذین",
    countryOfOrigin: "ایران",
    category: "hair",
    brand: "azin-botanica",
    basePrice: 1_150_000,
    skinTypes: ["ALL"],
    hairTypes: ["DRY", "COLORED", "CURLY"],
    purposes: ["تغذیه", "ترمیم ظاهری", "نرمی"],
    collections: ["hair-care"],
    featured: true,
    variants: [{ name: "۲۰۰ میلی‌لیتر", stock: 24 }],
    ingredients: [
      { name: "روغن آرگان", note: "تغذیه" },
      { name: "کراتین هیدرولیزه", note: "مراقبت" },
      { name: "کرهٔ شی", note: "نرمی" },
    ],
    attributes: [
      { label: "نوع مو", value: "خشک و آسیب‌دیده" },
      { label: "زمان ماندن", value: "۱۰ دقیقه" },
      { label: "فرمت", value: "جار" },
      { label: "دفعات استفاده", value: "هفتگی" },
    ],
    seoDescription: "ماسک مو کراتین و آرگان آذین برای موهای خشک و رنگ‌شده؛ نرمی و مراقبت هفتگی.",
  },
  {
    slug: "hair-oil",
    name: "روغن آرگان مو",
    subtitle: "برای درخشش و کنترل موخوره",
    description:
      "روغنی سبک با آرگان، جوجوبا و ویتامین E که نوک مو را نرم می‌کند و درخشش طبیعی می‌بخشد. بدون حس چربی.",
    howToUse: "دو تا سه قطره را بین کف دست پخش کنید و روی موهای خشک یا نیمه‌خشک از میانه تا نوک بزنید.",
    ingredientsText:
      "Argania Spinosa Kernel Oil, Simmondsia Chinensis Seed Oil, Squalane, Tocopherol, Helianthus Annuus Seed Oil",
    warnings: "فقط مصرف خارجی. دور از دسترس کودکان نگهداری شود.",
    manufacturer: "آزمایشگاه آذین",
    countryOfOrigin: "ایران",
    category: "hair",
    brand: "azin-botanica",
    basePrice: 890_000,
    skinTypes: ["ALL"],
    hairTypes: ["ALL", "DRY", "COLORED", "CURLY"],
    purposes: ["درخشش", "کنترل موخوره"],
    collections: ["hair-care"],
    variants: [{ name: "۵۰ میلی‌لیتر", stock: 33 }],
    ingredients: [
      { name: "روغن آرگان", note: "مراکش" },
      { name: "جوجوبا", note: "سبک" },
      { name: "ویتامین E", note: "آنتی‌اکسیدان" },
    ],
    attributes: [
      { label: "بافت", value: "روغن سبک" },
      { label: "زمان استفاده", value: "روزانه" },
      { label: "فرمت", value: "قطره‌چکان" },
      { label: "منبع گیاهی", value: "بله" },
    ],
    seoDescription: "روغن آرگان مو آذین با جوجوبا و ویتامین E برای درخشش طبیعی و کنترل ظاهر موخوره.",
  },
  {
    slug: "body-lotion",
    name: "لوسیون بدن جو دوسر",
    subtitle: "آبرسانی روزانه برای پوست خشک",
    description:
      "لوسیونی سبک با عصارهٔ جو دوسر، شی و گلیسیرین که سریع جذب می‌شود و پوست را نرم نگه می‌دارد. بدون عطر سنگین.",
    howToUse: "روزانه پس از حمام روی پوست بدن ماساژ دهید. برای پوست خشک‌تر دو بار در روز استفاده کنید.",
    ingredientsText:
      "Aqua, Glycerin, Butyrospermum Parkii Butter, Avena Sativa Kernel Extract, Cetearyl Alcohol, Panthenol, Tocopherol",
    warnings: "فقط مصرف خارجی. از تماس با چشم پرهیز کنید.",
    manufacturer: "آزمایشگاه آذین",
    countryOfOrigin: "ایران",
    category: "body",
    brand: "azin",
    basePrice: 690_000,
    skinTypes: ["ALL", "DRY", "NORMAL", "SENSITIVE"],
    hairTypes: ["ALL"],
    purposes: ["آبرسانی", "نرمی"],
    collections: ["body-care", "daily-routine", "moisturizing"],
    variants: [
      { name: "۲۵۰ میلی‌لیتر", stock: 55 },
      { name: "۵۰۰ میلی‌لیتر", price: 1_150_000, stock: 21 },
    ],
    ingredients: [
      { name: "عصارهٔ جو دوسر", note: "آرام‌کننده" },
      { name: "کرهٔ شی", note: "تغذیه" },
      { name: "گلیسیرین", note: "آبرسانی" },
    ],
    attributes: [
      { label: "بافت", value: "لوسیون سبک" },
      { label: "زمان استفاده", value: "روزانه" },
      { label: "فرمت", value: "پمپ" },
      { label: "بدون عطر سنگین", value: "بله" },
    ],
    seoDescription: "لوسیون بدن جو دوسر آذین با کرهٔ شی و گلیسیرین؛ آبرسانی روزانه برای پوست خشک.",
  },
  {
    slug: "body-scrub",
    name: "اسکراب بدن شکر و گل رز",
    subtitle: "لایه‌برداری ملایم با روغن‌های گیاهی",
    description:
      "اسکرابی با دانه‌های شکر و روغن گل رز که پوست بدن را نرم می‌کند و پس از شست‌وشو احساس خشکی نمی‌گذارد.",
    howToUse: "روی پوست مرطوب ماساژ دهید و بشویید. هفته‌ای یک یا دو بار استفاده کنید.",
    ingredientsText:
      "Sucrose, Helianthus Annuus Seed Oil, Cocos Nucifera Oil, Rosa Damascena Flower Oil, Tocopherol, Silica",
    warnings: "روی پوست زخم یا تحریک‌شده استفاده نکنید. کف حمام ممکن است لغزنده شود.",
    manufacturer: "آزمایشگاه آذین",
    countryOfOrigin: "ایران",
    category: "body",
    brand: "azin-botanica",
    basePrice: 740_000,
    skinTypes: ["ALL", "NORMAL", "DRY", "OILY", "COMBINATION"],
    hairTypes: ["ALL"],
    purposes: ["لایه‌برداری", "نرمی"],
    collections: ["body-care"],
    variants: [{ name: "۲۰۰ میلی‌لیتر", stock: 29 }],
    ingredients: [
      { name: "شکر", note: "لایه‌بردار طبیعی" },
      { name: "روغن گل رز", note: "تغذیه" },
      { name: "روغن نارگیل", note: "نرمی" },
    ],
    attributes: [
      { label: "بافت", value: "خامه‌ای دانه‌دار" },
      { label: "دفعات استفاده", value: "هفته‌ای ۱ تا ۲ بار" },
      { label: "فرمت", value: "جار شیشه‌ای" },
      { label: "منبع گیاهی", value: "بله" },
    ],
    seoDescription: "اسکراب بدن شکر و گل رز آذین؛ لایه‌برداری ملایم و تغذیهٔ پوست بدن با روغن‌های گیاهی.",
  },
  {
    slug: "hand-cream",
    name: "کرم دست شی و بیزابولول",
    subtitle: "برای دست‌های خشک و نیازمند مراقبت",
    description:
      "کرم دستی غنی اما جذب‌شونده با شی، گلیسیرین و بیزابولول که پوست دست را نرم می‌کند. مناسب استفادهٔ مکرر در طول روز.",
    howToUse: "هر زمان که دست‌ها خشک شد، مقدار کمی را ماساژ دهید. برای نتیجهٔ بهتر شب‌ها ضخیم‌تر استفاده کنید.",
    ingredientsText:
      "Aqua, Glycerin, Butyrospermum Parkii Butter, Cetearyl Alcohol, Bisabolol, Panthenol, Tocopherol",
    warnings: "فقط مصرف خارجی. دور از دسترس کودکان نگهداری شود.",
    manufacturer: "آزمایشگاه آذین",
    countryOfOrigin: "ایران",
    category: "body",
    brand: "azin",
    basePrice: 380_000,
    skinTypes: ["ALL", "DRY", "NORMAL"],
    hairTypes: ["ALL"],
    purposes: ["آبرسانی", "آرامش"],
    collections: ["body-care", "daily-routine", "moisturizing"],
    variants: [{ name: "۵۰ میلی‌لیتر", stock: 74 }],
    ingredients: [
      { name: "کرهٔ شی", note: "تغذیه" },
      { name: "بیزابولول", note: "آرام‌کننده" },
      { name: "گلیسیرین", note: "آبرسانی" },
    ],
    attributes: [
      { label: "بافت", value: "کرم جذب‌شونده" },
      { label: "زمان استفاده", value: "هر زمان" },
      { label: "فرمت", value: "تیوب فلزی" },
      { label: "بدون عطر", value: "بله" },
    ],
    seoDescription: "کرم دست آذین با کرهٔ شی و بیزابولول؛ مراقبت و آبرسانی برای دست‌های خشک.",
  },
  {
    slug: "lip-balm",
    name: "بالم لب گل رز",
    subtitle: "مرطوب‌کنندهٔ لب با موم کاندلیلا و شی",
    description:
      "بالـمی نرم با شی، موم کاندلیلا و روغن گل رز که لب‌ها را مرطوب نگه می‌دارد. بدون رنگ و بدون درخشش چسبناک.",
    howToUse: "هر زمان که لب‌ها خشک شد، مقدار کمی روی لب بزنید.",
    ingredientsText:
      "Butyrospermum Parkii Butter, Candelilla Cera, Helianthus Annuus Seed Oil, Rosa Damascena Flower Oil, Tocopherol",
    warnings: "فقط مصرف خارجی. در دمای بالای ۳۰ درجه ممکن است نرم شود.",
    manufacturer: "آزمایشگاه آذین",
    countryOfOrigin: "ایران",
    category: "body",
    brand: "azin-botanica",
    basePrice: 290_000,
    skinTypes: ["ALL", "DRY", "SENSITIVE", "NORMAL"],
    hairTypes: ["ALL"],
    purposes: ["آبرسانی لب", "آرامش"],
    collections: ["body-care", "daily-routine", "sensitive-skin"],
    variants: [{ name: "۱۵ گرم", stock: 81 }],
    ingredients: [
      { name: "کرهٔ شی", note: "تغذیه" },
      { name: "موم کاندلیلا", note: "گیاهی" },
      { name: "روغن گل رز", note: "اسانس طبیعی" },
    ],
    attributes: [
      { label: "بافت", value: "بالم جامد" },
      { label: "رنگ", value: "بی‌رنگ" },
      { label: "فرمت", value: "قوطی فلزی" },
      { label: "منبع گیاهی", value: "بله" },
    ],
    seoDescription: "بالم لب گل رز آذین با کرهٔ شی و موم کاندلیلا؛ مرطوب‌کنندهٔ بدون رنگ برای لب‌های خشک.",
  },
  {
    slug: "foundation",
    name: "کرم پودر پوست‌نما",
    subtitle: "پوشش سبک و طبیعی با پردهٔ مات",
    description:
      "کرم پودری با بافت سبک که رنگ پوست را یکدست نشان می‌دهد بدون اینکه سنگین به نظر برسد. حاوی نیاسین‌آمید و گلیسیرین برای راحتی پوست.",
    howToUse: "پس از مرطوب‌کننده و ضدآفتاب، مقدار کم را با انگشت یا براش روی صورت پخش کنید.",
    ingredientsText:
      "Aqua, CI 77891, Glycerin, Dimethicone, Niacinamide, Talc, Panthenol, Sodium Hyaluronate",
    warnings: "فقط مصرف خارجی. در صورت حساسیت مصرف را متوقف کنید. بعد از استفاده درب را ببندید.",
    manufacturer: "استودیو آذین",
    countryOfOrigin: "ایران",
    category: "makeup",
    brand: "azin-studio",
    basePrice: 1_380_000,
    skinTypes: ["ALL", "NORMAL", "DRY", "OILY", "COMBINATION"],
    hairTypes: ["ALL"],
    purposes: ["پوشش طبیعی", "یکدست‌کردن رنگ"],
    collections: ["makeup", "daily-routine"],
    featured: true,
    variants: [
      { name: "شید ۱، شیری", stock: 17 },
      { name: "شید ۲، بژ", stock: 23 },
      { name: "شید ۳، گندمی", stock: 11 },
    ],
    ingredients: [
      { name: "نیاسین‌آمید", note: "مراقبت" },
      { name: "گلیسیرین", note: "آبرسانی" },
      { name: "هیالورونیک اسید", note: "آبرسانی" },
    ],
    attributes: [
      { label: "پوشش", value: "سبک تا متوسط" },
      { label: "پرده", value: "مات طبیعی" },
      { label: "تعداد شید", value: "۳" },
      { label: "فرمت", value: "بطری پمپی" },
    ],
    seoDescription: "کرم پودر پوست‌نما آذین با پوشش سبک و پردهٔ مات طبیعی؛ حاوی نیاسین‌آمید و گلیسیرین.",
  },
  {
    slug: "lipstick",
    name: "رژ لب مخملی",
    subtitle: "رنگی با پردهٔ مخملی و مرطوب",
    description:
      "رژلبی با بافت مخملی و رنگ‌های زمینی که به‌راحتی روی لب می‌نشیند. حاوی شی و ویتامین E برای راحتی بیشتر.",
    howToUse: "از مرکز لب به بیرون بزنید. برای پردهٔ سبک‌تر با انگشت پخش کنید.",
    ingredientsText:
      "Ricinus Communis Seed Oil, Candelilla Cera, Butyrospermum Parkii Butter, Tocopherol, CI 77491, CI 15850",
    warnings: "فقط مصرف خارجی. در دمای بالا نگهداری نکنید.",
    manufacturer: "استودیو آذین",
    countryOfOrigin: "ایران",
    category: "makeup",
    brand: "azin-studio",
    basePrice: 980_000,
    skinTypes: ["ALL"],
    hairTypes: ["ALL"],
    purposes: ["رنگ لب", "مرطوب‌سازی"],
    collections: ["makeup"],
    variants: [
      { name: "نود رز", stock: 21 },
      { name: "آجری", stock: 14 },
      { name: "توت‌فرنگی", stock: 0 },
    ],
    ingredients: [
      { name: "کرهٔ شی", note: "مرطوب‌کننده" },
      { name: "موم کاندلیلا", note: "گیاهی" },
      { name: "ویتامین E", note: "آنتی‌اکسیدان" },
    ],
    attributes: [
      { label: "پرده", value: "مخملی" },
      { label: "تعداد رنگ", value: "۳" },
      { label: "فرمت", value: "استیک" },
      { label: "رنگ‌بندی", value: "زمینی" },
    ],
    seoDescription: "رژ لب مخملی آذین با کرهٔ شی و ویتامین E؛ رنگ‌های زمینی با پردهٔ مخملی و راحت.",
  },
  {
    slug: "blush",
    name: "رژگونه کرمی",
    subtitle: "رنگ طبیعی با بافت کرمی و قابل‌پخش",
    description:
      "رژگونه‌ای کرمی که با انگشت به‌راحتی پخش می‌شود و به پوست درخشش طبیعی می‌دهد. برای استفادهٔ روی گونه و پلک مناسب است.",
    howToUse: "مقدار کمی روی گونه بزنید و با انگشت یا اسفنج پخش کنید. لایه‌به‌لایه استفاده کنید.",
    ingredientsText:
      "Caprylic/Capric Triglyceride, Candelilla Cera, Butyrospermum Parkii Butter, Tocopherol, CI 77491, CI 77891",
    warnings: "فقط مصرف خارجی. در جای خنک نگهداری شود.",
    manufacturer: "استودیو آذین",
    countryOfOrigin: "ایران",
    category: "makeup",
    brand: "azin-studio",
    basePrice: 840_000,
    skinTypes: ["ALL", "NORMAL", "DRY", "OILY", "COMBINATION"],
    hairTypes: ["ALL"],
    purposes: ["رنگ گونه", "درخشش"],
    collections: ["makeup"],
    variants: [
      { name: "هلویی", stock: 19 },
      { name: "رز خاکی", stock: 26 },
    ],
    ingredients: [
      { name: "کرهٔ شی", note: "بافت کرمی" },
      { name: "موم کاندلیلا", note: "گیاهی" },
      { name: "ویتامین E", note: "آنتی‌اکسیدان" },
    ],
    attributes: [
      { label: "بافت", value: "کرمی" },
      { label: "پرده", value: "طبیعی" },
      { label: "تعداد رنگ", value: "۲" },
      { label: "فرمت", value: "کامپکت" },
    ],
    seoDescription: "رژگونه کرمی آذین با بافت قابل‌پخش و رنگ طبیعی؛ مناسب گونه و پلک.",
  },
  {
    slug: "perfume",
    name: "عطر امضای آذین",
    subtitle: "ادوپرفیوم با نت‌های مرکبات، گل رز و چوب صندل",
    description:
      "عطری گرم و آرام با آغاز مرکباتی، قلب گل رز و پایهٔ چوب صندل و مشک. برای استفادهٔ روزانه و شبانه طراحی شده است.",
    howToUse: "روی نقاط نبض، مانند مچ دست و گردن، از فاصلهٔ ۱۵ سانتی‌متر اسپری کنید. روی پوست مرطوب ماندگاری بیشتری دارد.",
    ingredientsText:
      "Alcohol Denat., Parfum, Aqua, Limonene, Linalool, Citronellol, Geraniol, Coumarin",
    warnings:
      "قابل اشتعال است. دور از حرارت و آتش نگهداری کنید. از تماس با چشم پرهیز کنید. حاوی آلرژن‌های عطری.",
    manufacturer: "استودیو آذین",
    countryOfOrigin: "ایران",
    category: "fragrance",
    brand: "azin-studio",
    basePrice: 2_450_000,
    skinTypes: ["ALL"],
    hairTypes: ["ALL"],
    purposes: ["عطر"],
    collections: ["fragrance"],
    featured: true,
    variants: [
      { name: "۵۰ میلی‌لیتر", stock: 16 },
      { name: "۱۰۰ میلی‌لیتر", price: 3_450_000, stock: 3 },
    ],
    ingredients: [
      { name: "برگاموت", note: "نت آغازین" },
      { name: "گل رز", note: "نت میانی" },
      { name: "چوب صندل", note: "نت پایه" },
    ],
    attributes: [
      { label: "غلظت", value: "ادوپرفیوم" },
      { label: "خانوادهٔ عطر", value: "گلی چوبی" },
      { label: "ماندگاری", value: "۶ تا ۸ ساعت" },
      { label: "فرمت", value: "بطری شیشه‌ای" },
    ],
    seoDescription: "عطر امضای آذین با نت‌های برگاموت، گل رز و چوب صندل؛ ادوپرفیوم گرم و آرام برای روز و شب.",
  },
];

type UserSeed = { email: string; name: string; role: "CUSTOMER" | "ADMIN"; phone?: string };

const userSeeds: UserSeed[] = [
  { email: ADMIN_EMAIL, name: "مدیر آذین", role: "ADMIN", phone: "۰۹۱۲۰۰۰۰۰۰۰" },
  { email: "sara@example.com", name: "سارا محمدی", role: "CUSTOMER", phone: "۰۹۱۲۱۱۱۲۲۳۳" },
  { email: "nika@example.com", name: "نیکا رضایی", role: "CUSTOMER", phone: "۰۹۳۵۴۴۴۵۵۶۶" },
  { email: "reza@example.com", name: "رضا کریمی", role: "CUSTOMER", phone: "۰۹۱۹۸۸۸۷۷۶۶" },
];

const categorySeeds = [
  { slug: "skincare", name: "مراقبت پوست", description: "پاک‌سازی، آبرسانی، محافظت و مراقبت روزانهٔ پوست." },
  { slug: "hair", name: "مراقبت مو", description: "شست‌وشو، تغذیه و مراقبت از مو و پوست سر." },
  { slug: "body", name: "مراقبت بدن", description: "لوسیون، اسکراب، مراقبت دست و لب." },
  { slug: "makeup", name: "آرایش", description: "رنگ و پردهٔ طبیعی برای آرایش روزانه." },
  { slug: "fragrance", name: "عطر", description: "رایحه‌های امضای آذین." },
  { slug: "skincare-cleansing", name: "پاک‌سازی پوست", description: "شوینده، میسلار و روغن پاک‌کننده.", parent: "skincare" },
  { slug: "skincare-treatments", name: "سرم و درمان", description: "سرم، ماسک و مراقبت هدفمند.", parent: "skincare" },
  { slug: "hair-wash", name: "شست‌وشوی مو", description: "شامپو و نرم‌کننده.", parent: "hair" },
];

const labelSeeds = [
  { slug: "new-arrival", name: "تازه رسیده", color: "#2F7D5B", textColor: "#FFFFFF", sortOrder: 0 },
  { slug: "best-seller", name: "پرفروش", color: "#C52E66", textColor: "#FFFCFA", sortOrder: 1 },
  { slug: "limited-edition", name: "محدود", color: "#7A3E8F", textColor: "#FFFCFA", sortOrder: 2 },
  { slug: "special-offer", name: "پیشنهاد ویژه", color: "#B42318", textColor: "#FFFCFA", sortOrder: 3 },
  { slug: "editors-choice", name: "انتخاب سردبیر", color: "#3A5A78", textColor: "#FFFFFF", sortOrder: 4 },
  { slug: "almost-sold-out", name: "آخرین موجودی", color: "#A65B00", textColor: "#FFFFFF", sortOrder: 5 },
];

const brandSeeds = [
  { slug: "azin", name: "AZIN", description: "خط اصلی مراقبت روزانهٔ آذین.", country: "ایران", sort: 0 },
  { slug: "azin-lab", name: "AZIN LAB", description: "فرمولاسیون‌های هدفمند با فعال‌های آزمایشگاهی.", country: "ایران", sort: 1 },
  { slug: "azin-botanica", name: "AZIN BOTANICA", description: "خط گیاهی با روغن‌ها و عصاره‌های طبیعی.", country: "ایران", sort: 2 },
  { slug: "azin-studio", name: "AZIN STUDIO", description: "آرایش و عطر با نگاه استودیویی.", country: "ایران", sort: 3 },
];

const collectionSeeds = [
  { slug: "daily-routine", title: "روتین روزانه", kind: "ROUTINE", description: "چهار قدم ساده برای صبح و شب." },
  { slug: "cleansing", title: "پاک‌سازی", kind: "ROUTINE", description: "از روغن پاک‌کننده تا فوم ملایم." },
  { slug: "moisturizing", title: "آبرسانی", kind: "ROUTINE", description: "برای پوستی که کم‌آب است." },
  { slug: "sun-care", title: "مراقبت از آفتاب", kind: "ROUTINE", description: "محافظت روزانه، بدون پردهٔ سنگین." },
  { slug: "oily-skin", title: "پوست چرب", kind: "CONCERN", description: "تعادل چربی و ظاهر منافذ." },
  { slug: "dry-skin", title: "پوست خشک", kind: "CONCERN", description: "تغذیه و بازگرداندن رطوبت." },
  { slug: "sensitive-skin", title: "پوست حساس", kind: "CONCERN", description: "فرمول‌های ساده و آرام‌کننده." },
  { slug: "brightening", title: "درخشش", kind: "CONCERN", description: "برای ظاهر یکدست و شفاف." },
  { slug: "hair-care", title: "مراقبت مو", kind: "ROUTINE", description: "شست‌وشو، نرم‌کننده و ماسک." },
  { slug: "body-care", title: "مراقبت بدن", kind: "ROUTINE", description: "از حمام تا مراقبت روزانه." },
  { slug: "makeup", title: "آرایش", kind: "EDITORIAL", description: "رنگ‌های زمینی و پردهٔ طبیعی." },
  { slug: "fragrance", title: "عطر", kind: "EDITORIAL", description: "رایحه‌ای که امضای توست." },
];

const articleSeeds = [
  {
    slug: "morning-routine",
    title: "یک روتین صبحگاهی که واقعاً انجام می‌شود",
    excerpt: "چهار قدم کوتاه برای صبح‌هایی که وقت کم است و پوست هنوز بیدار نشده.",
    coverImage: "/images/editorial/oil-rosemary.jpg",
    body: `صبح‌ها لازم نیست پوست را با ده محصول بیدار کنیم. یک روتین کوتاه، اگر درست چیده شود، از بسیاری از روتین‌های طولانی مؤثرتر است.

با یک شویندهٔ ملایم شروع کنید. هدف، برداشتن چربی شبانه است، نه خشک‌کردن پوست. سپس یک سرم ساده بزنید؛ اگر پوست‌تان کم‌آب است، هیالورونیک اسید و اگر ظاهر رنگ پوست برایتان مهم است، ویتامین C.

مرطوب‌کننده را روی پوست کمی مرطوب بزنید و در آخر ضدآفتاب. همین. اگر پوست‌تان خشک است، یک قطره روغن صورت را با مرطوب‌کننده مخلوط کنید.

مهم‌ترین بخش روتین، تکرار آن است. محصولی که هر روز استفاده نکنید، هرقدر هم خوب باشد، تفاوتی ایجاد نمی‌کند.`,
  },
  {
    slug: "sunscreen-guide",
    title: "ضدآفتاب را چطور انتخاب کنیم؟",
    excerpt: "تفاوت فیلتر معدنی و شیمیایی، مقدار درست مصرف و تجدید آن در طول روز.",
    coverImage: "/images/editorial/rose.jpg",
    body: `انتخاب ضدآفتاب بیشتر از عدد SPF به پوست شما بستگی دارد. فیلترهای معدنی برای پوست حساس آرام‌تر هستند؛ فیلترهای شیمیایی بافت سبک‌تری دارند.

مقدار مصرف مهم‌تر از برند است. برای صورت، حدود دو بند انگشت محصول لازم است. بیشتر مردم کمتر از یک‌سوم این مقدار را استفاده می‌کنند.

اگر در خانه هستید و پشت پنجره می‌نشینید، ضدآفتاب را فراموش نکنید. در فضای باز هر دو ساعت تجدید کنید. برای پوست چرب، پردهٔ مات و برای پوست خشک، فرمول مرطوب‌کننده را انتخاب کنید.`,
  },
  {
    slug: "ingredient-notes",
    title: "مواد مؤثر را ساده بخوانیم",
    excerpt: "نیاسین‌آمید، سرامید، ویتامین C و رز هیپ؛ هر کدام برای چه پوستی؟",
    coverImage: "/images/products/serum-niacinamide.jpg",
    body: `نیاسین‌آمید برای پوست چرب و مختلط انتخاب خوبی است؛ به تعادل چربی کمک می‌کند و معمولاً تحمل‌پذیری بالایی دارد.

سرامید برای پوست خشک و حساس است. این ماده به حفظ سد رطوبتی پوست کمک می‌کند و در کرم‌های شبانهٔ آرام پیدا می‌شود.

ویتامین C یک آنتی‌اکسیدان است و در سرم‌های صبحگاهی استفاده می‌شود. اگر پوست حساسی دارید، با غلظت پایین شروع کنید.

رز هیپ روغنی سبک است که برای پوست خشک و کم‌آب مناسب است. هیچ‌کدام از این مواد جای مشورت با پزشک پوست را نمی‌گیرد؛ اگر پوست‌تان در حال درمان است، ترکیب‌ها را با پزشک‌تان هماهنگ کنید.`,
  },
];

const pageSeeds = [
  { slug: "about", title: "دربارهٔ آذین", body: "آذین یک خانهٔ مراقبت پوست است که با این باور شروع شد که روتین خوب باید ساده، شفاف و قابل تکرار باشد.\n\nما محصولات را در ایران فرموله می‌کنیم و مواد اولیه را با تمرکز بر تحمل‌پذیری و شفافیت انتخاب می‌کنیم. اطلاعات کامل مواد روی هر صفحهٔ محصول آمده است.\n\nاین وب‌سایت یک پروژهٔ نمایشی است و محصولات و اطلاعات آن واقعی نیستند." },
  { slug: "contact", title: "تماس با ما", body: "برای پرسش دربارهٔ سفارش، محصول یا همکاری، به hello@azin.example بنویسید.\n\nتلفن پشتیبانی: ۰۲۱-۰۰۰۰۰۰۰۰ (نمایشی)\n\nشنبه تا چهارشنبه، ۱۰ تا ۱۸." },
  { slug: "shipping", title: "ارسال و تحویل", body: "سفارش‌ها در تهران با پیک و در شهرستان‌ها با پست ارسال می‌شوند. زمان آماده‌سازی یک تا دو روز کاری است.\n\nهزینهٔ ارسال استاندارد ۴۹٬۰۰۰ تومان و ارسال سریع ۸۹٬۰۰۰ تومان است. سفارش‌های بالای ۱٬۵۰۰٬۰۰۰ تومان ارسال رایگان دارند.\n\nاین اطلاعات نمایشی است و در پنل مدیریت قابل تغییر است." },
  { slug: "returns", title: "بازگشت کالا", body: "محصولات بازنشده تا ۷ روز پس از تحویل قابل بازگشت هستند. محصولاتی که مهر بهداشتی آن‌ها باز شده باشد، به دلیل مسائل بهداشتی قابل بازگشت نیستند.\n\nبرای شروع بازگشت، شمارهٔ سفارش را به پشتیبانی ارسال کنید. این سیاست نمایشی است." },
  { slug: "privacy", title: "حریم خصوصی", body: "اطلاعات حساب و سفارش‌ها فقط برای ارائهٔ خدمات فروشگاه استفاده می‌شود. رمز عبور به‌صورت هش‌شده ذخیره می‌شود و اطلاعات کارت بانکی در این نسخهٔ نمایشی دریافت نمی‌شود.\n\nاین متن یک نمونهٔ نمایشی است و پیش از استفادهٔ تجاری باید با مشاور حقوقی بازبینی شود." },
  { slug: "terms", title: "شرایط استفاده", body: "این وب‌سایت یک پروژهٔ نمایشی برای ارزیابی فنی و طراحی است. هیچ تراکنش مالی واقعی انجام نمی‌شود و سفارش‌ها صرفاً در پایگاه دادهٔ نمایشی ثبت می‌شوند.\n\nاستفاده از تصاویر، نام‌ها و اطلاعات محصولات بدون هماهنگی مجاز نیست." },
  { slug: "faq", title: "پرسش‌های متداول", body: "آیا امکان بازگشت وجود دارد؟ بله، تا ۷ روز برای محصولات بازنشده.\n\nآیا ارسال رایگان است؟ برای سفارش‌های بالای ۱٬۵۰۰٬۰۰۰ تومان بله.\n\nآیا محصولات واقعی هستند؟ این فروشگاه یک نمایش فنی است و محصولات واقعی نیستند." },
];

async function main() {
  if (IS_PRODUCTION && process.env.ALLOW_DESTRUCTIVE_SEED !== "true") {
    throw new Error(
      "Refusing to run the destructive demo seed in production. " +
      "Set ALLOW_DESTRUCTIVE_SEED=true only for a disposable staging database after a verified backup.",
    );
  }
  if (!DEMO_PASSWORD) {
    throw new Error("ADMIN_PASSWORD is required when seeding outside local development.");
  }

  console.log("Seeding AZIN demo data (this deletes existing demo records)…");

  // Clean in dependency-safe order.
  await prisma.order.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.productLabel.deleteMany();
  await prisma.product.deleteMany();
  await prisma.collection.deleteMany();
  await prisma.category.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.article.deleteMany();
  await prisma.banner.deleteMany();
  await prisma.page.deleteMany();
  await prisma.storeSetting.deleteMany();
  await prisma.newsletterSubscriber.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  const users = new Map<string, { id: string }>();
  for (const seed of userSeeds) {
    const user = await prisma.user.create({
      data: {
        email: seed.email,
        name: seed.name,
        phone: seed.phone,
        passwordHash,
        role: seed.role,
      },
    });
    users.set(seed.email, user);
  }

  const sara = users.get("sara@example.com")!;
  const nika = users.get("nika@example.com")!;
  const reza = users.get("reza@example.com")!;
  const admin = users.get(ADMIN_EMAIL)!;

  await prisma.address.createMany({
    data: [
      { userId: sara.id, fullName: "سارا محمدی", phone: "۰۹۱۲۱۱۱۲۲۳۳", province: "تهران", city: "تهران", postalCode: "1968763411", line1: "خیابان ولیعصر، کوچهٔ بهار، پلاک ۱۲", isDefault: true },
      { userId: nika.id, fullName: "نیکا رضایی", phone: "۰۹۳۵۴۴۴۵۵۶۶", province: "اصفهان", city: "اصفهان", postalCode: "8145678912", line1: "خیابان چهارباغ بالا، کوچهٔ گل‌ها، پلاک ۸", isDefault: true },
    ],
  });

  const categories = new Map<string, { id: string }>();
  for (let i = 0; i < categorySeeds.length; i++) {
    const c = categorySeeds[i];
    const created = await prisma.category.create({
      data: {
        slug: c.slug,
        name: c.name,
        description: c.description,
        sortOrder: i,
        parentId: "parent" in c ? categories.get(c.parent as string)?.id ?? null : null,
      },
    });
    categories.set(c.slug, created);
  }

  const labels = new Map<string, { id: string }>();
  for (const label of labelSeeds) {
    const created = await prisma.productLabel.create({ data: label });
    labels.set(label.slug, created);
  }

  const brands = new Map<string, { id: string }>();
  for (const b of brandSeeds) {
    const created = await prisma.brand.create({
      data: { slug: b.slug, name: b.name, description: b.description, country: b.country },
    });
    brands.set(b.slug, created);
  }

  const collections = new Map<string, { id: string }>();
  for (let i = 0; i < collectionSeeds.length; i++) {
    const c = collectionSeeds[i];
    const created = await prisma.collection.create({
      data: {
        slug: c.slug,
        title: c.title,
        description: c.description,
        kind: c.kind as "CONCERN" | "ROUTINE" | "EDITORIAL",
        sortOrder: i,
        imageUrl: `/images/products/${products[i % products.length].slug}.jpg`,
      },
    });
    collections.set(c.slug, created);
  }

  const categoryOverrides: Record<string, string> = {
    "cleanser": "skincare-cleansing",
    "cleansing-oil": "skincare-cleansing",
    "micellar": "skincare-cleansing",
    "serum-vitamin-c": "skincare-treatments",
    "serum-niacinamide": "skincare-treatments",
    "cream-ceramide": "skincare-treatments",
    "shampoo": "hair-wash",
    "conditioner": "hair-wash",
  };
  const createdProducts = new Map<string, { id: string; variants: Array<{ id: string; price: number; name: string }> }>();
  for (const p of products) {
    const categorySlug = categoryOverrides[p.slug] ?? p.category;
    const created = await prisma.product.create({
      data: {
        name: p.name,
        slug: p.slug,
        subtitle: p.subtitle,
        description: p.description,
        howToUse: p.howToUse,
        ingredientsText: p.ingredientsText,
        warnings: p.warnings,
        manufacturer: p.manufacturer,
        countryOfOrigin: p.countryOfOrigin,
        basePrice: p.basePrice,
        compareAtPrice: p.compareAtPrice,
        categoryId: categories.get(categorySlug)!.id,
        brandId: brands.get(p.brand)!.id,
        status: "ACTIVE",
        lowStockThreshold: 5,
        tags: p.purposes,
        skinTypes: p.skinTypes,
        hairTypes: p.hairTypes,
        purposes: p.purposes,
        searchText: normalizePersian(
          [p.name, p.subtitle, p.description, p.ingredientsText, p.purposes.join(" "), p.category, "AZIN"].join(" "),
        ),
        isFeatured: Boolean(p.featured),
        seoTitle: `${p.name} | AZIN`,
        seoDescription: p.seoDescription,
        images: {
          create: [
            { url: `/images/products/${p.slug}.jpg`, alt: p.name, sortOrder: 0 },
          ],
        },
        variants: {
          create: p.variants.map((v, index) => ({
            name: v.name,
            sku: `AZ-${p.slug.toUpperCase().replace(/-/g, "").slice(0, 12)}-${index + 1}`,
            price: v.price ?? p.basePrice,
            compareAtPrice: v.compareAtPrice ?? (v.price ? undefined : p.compareAtPrice),
            imageUrl: `/images/products/${p.slug}.jpg`,
            stock: v.stock,
            sortOrder: index,
          })),
        },
        ingredients: {
          create: p.ingredients.map((ing, index) => ({ ...ing, sortOrder: index })),
        },
        attributes: {
          create: p.attributes.map((attr, index) => ({ ...attr, sortOrder: index })),
        },
        collections: { connect: p.collections.map((slug) => ({ id: collections.get(slug)!.id })) },
      },
      include: { variants: { orderBy: { sortOrder: "asc" }, select: { id: true, price: true, name: true } } },
    });
    createdProducts.set(p.slug, created);
  }

  const labelAssignments: Array<[string, string[]]> = [
    ["serum-vitamin-c", ["best-seller", "editors-choice"]],
    ["cream-ceramide", ["best-seller"]],
    ["sunscreen", ["best-seller", "special-offer"]],
    ["facial-oil", ["editors-choice", "limited-edition"]],
    ["perfume", ["limited-edition", "special-offer"]],
    ["lipstick", ["special-offer", "almost-sold-out"]],
    ["foundation", ["new-arrival"]],
    ["serum-niacinamide", ["new-arrival"]],
    ["hair-mask", ["best-seller"]],
    ["body-lotion", ["new-arrival"]],
  ];
  for (const [productSlug, labelSlugs] of labelAssignments) {
    const product = createdProducts.get(productSlug);
    if (!product) continue;
    await prisma.productLabelAssignment.createMany({
      data: labelSlugs.map((slug) => ({ productId: product.id, labelId: labels.get(slug)!.id })),
      skipDuplicates: true,
    });
  }

  // Approved demonstration reviews. They are labelled as such in the interface.
  const reviewSeeds = [
    { product: "serum-vitamin-c", user: sara, rating: 5, title: "برای صبح‌ها عالی", body: "بافتش سبکه و زیر ضدآفتاب گلوله نمی‌شه. بعد از سه هفته استفاده، پوستم شفاف‌تر به نظر می‌رسه." },
    { product: "serum-vitamin-c", user: nika, rating: 4, title: "خوش‌بو و سبک", body: "رایحهٔ خیلی ملایمی داره. برای پوست مختلط من مناسب بود، ولی در روزهای گرم باید کم‌تر استفاده کنم." },
    { product: "cream-ceramide", user: sara, rating: 5, title: "خشکی رو کم کرد", body: "شب‌ها استفاده می‌کنم و صبح پوست‌ام نرمه. بافتش سنگین نیست و زیر آرایش هم می‌شه استفاده کرد." },
    { product: "cream-ceramide", user: reza, rating: 4, title: "آرام‌کننده", body: "برای پوست حساس من تحریک ایجاد نکرد. جارش هم قشنگه و بسته‌بندی محکمی داره." },
    { product: "sunscreen", user: nika, rating: 5, title: "سفیدی نمی‌ده", body: "بین ضدآفتاب‌های مینرال، این یکی پردهٔ مات خیلی طبیعی داره. برای پوست چرب من خوب بود." },
    { product: "sunscreen", user: sara, rating: 4, title: "برای روزهای معمولی", body: "زیر آرایش خوب می‌نشینه. فقط برای بیرون موندن طولانی باید تجدید کنم." },
    { product: "perfume", user: reza, rating: 5, title: "رایحهٔ گرم و آرام", body: "بوی گل رز و چوب صندل خیلی متعادله. برای محل کار مناسب است و زیاد سنگین نیست." },
    { product: "hair-mask", user: nika, rating: 5, title: "موهام نرم‌تر شد", body: "هفته‌ای یک بار استفاده می‌کنم. موهای رنگ‌شده‌ام بعد از شست‌وشو خیلی نرم‌تر شده." },
    { product: "lipstick", user: sara, rating: 4, title: "رنگ نود رز قشنگه", body: "پردهٔ مخملی داره و لبم رو خشک نمی‌کنه. برای روزهای کاری عالیه." },
    { product: "facial-oil", user: reza, rating: 5, title: "برای شب‌های خشک", body: "دو قطره کافیه. صبح پوست‌ام نرم و آرومه. بوی گل رزش هم ملایمه." },
  ];

  for (const r of reviewSeeds) {
    await prisma.review.create({
      data: {
        productId: createdProducts.get(r.product)!.id,
        userId: r.user.id,
        rating: r.rating,
        title: r.title,
        body: r.body,
        isApproved: true,
        isDemo: true,
        createdAt: new Date(Date.now() - Math.random() * 20 * 86400000),
      },
    });
  }

  // Recompute rating cache from approved reviews.
  for (const p of createdProducts.values()) {
    const agg = await prisma.review.aggregate({
      where: { productId: p.id, isApproved: true },
      _avg: { rating: true },
      _count: true,
    });
    await prisma.product.update({
      where: { id: p.id },
      data: { ratingAverage: agg._avg.rating ?? 0, ratingCount: agg._count },
    });
  }

  await prisma.wishlist.createMany({
    data: [
      { userId: sara.id, productId: createdProducts.get("perfume")!.id },
      { userId: sara.id, productId: createdProducts.get("facial-oil")!.id },
      { userId: sara.id, productId: createdProducts.get("hair-mask")!.id },
    ],
  });

  const coupons = await Promise.all([
    prisma.coupon.create({
      data: {
        code: "AZIN10",
        internalName: "کد معرفی آذین",
        title: "ده درصد تخفیف",
        description: "ده درصد تخفیف برای سفارش‌های بالای ۸۰۰٬۰۰۰ تومان",
        type: "PERCENT",
        scope: "ORDER",
        stackable: true,
        value: 10,
        minSubtotal: 800_000,
        maxDiscount: 300_000,
        maxUses: 200,
        isActive: true,
        startsAt: new Date(Date.now() - 10 * 86400000),
        endsAt: new Date(Date.now() + 60 * 86400000),
      },
    }),
    prisma.coupon.create({
      data: {
        code: "WELCOME150",
        internalName: "خوش‌آمدگویی",
        title: "۱۵۰ هزار تومان تخفیف خوش‌آمدگویی",
        description: "۱۵۰٬۰۰۰ تومان تخفیف برای اولین خرید بالای ۱٬۲۰۰٬۰۰۰ تومان",
        type: "FIXED",
        scope: "ORDER",
        stackable: true,
        value: 150_000,
        minSubtotal: 1_200_000,
        maxUses: 100,
        perUserLimit: 1,
        isActive: true,
        startsAt: new Date(Date.now() - 2 * 86400000),
        endsAt: new Date(Date.now() + 30 * 86400000),
      },
    }),
    prisma.coupon.create({
      data: {
        code: "SPRING20",
        internalName: "کمپین بهار منقضی",
        title: "بیست درصد بهاره",
        description: "کد منقضی‌شده برای آزمون اعتبارسنجی",
        type: "PERCENT",
        scope: "ORDER",
        stackable: true,
        value: 20,
        minSubtotal: 0,
        isActive: false,
        endsAt: new Date(Date.now() - 86400000),
      },
    }),
  ]);

  const lightPromotion = await prisma.coupon.create({
    data: {
      code: null,
      internalName: "campaign-light",
      title: "کمپین نور",
      description: "کمپین خودکار پانزده درصدی روی محصولات کالکسیون نور",
      message: "برای صبح‌های روشن: ۱۵٪ تخفیف روی انتخاب‌های کالکسیون نور تا پایان ماه.",
      bannerImage: "/images/editorial/campaign-glow.jpg",
      type: "PERCENT",
      scope: "PRODUCTS",
      automatic: true,
      stackable: true,
      priority: 10,
      value: 15,
      maxDiscount: 300_000,
      isActive: true,
      startsAt: new Date(Date.now() - 2 * 86400000),
      endsAt: new Date(Date.now() + 30 * 86400000),
    },
  });
  await prisma.promotionTargetProduct.createMany({
    data: ["serum-vitamin-c", "cream-ceramide", "sunscreen", "facial-oil"].map((slug) => ({
      promotionId: lightPromotion.id,
      productId: createdProducts.get(slug)!.id,
    })),
  });

  await prisma.coupon.create({
    data: {
      code: null,
      internalName: "free-shipping-week",
      title: "ارسال رایگان این هفته",
      description: "ارسال رایگان برای سفارش‌های بالای ۸۰۰٬۰۰۰ تومان",
      message: "این هفته سفارش‌های بالای ۸۰۰٬۰۰۰ تومان با ارسال رایگان به دستتان می‌رسد.",
      type: "FIXED",
      scope: "SHIPPING",
      automatic: true,
      stackable: true,
      priority: 5,
      value: 0,
      minSubtotal: 800_000,
      isActive: true,
      startsAt: new Date(Date.now() - 86400000),
      endsAt: new Date(Date.now() + 10 * 86400000),
    },
  });

  const hairPromotion = await prisma.coupon.create({
    data: {
      code: null,
      internalName: "hair-week",
      title: "هفتهٔ مو",
      description: "تخفیف خودکار ده درصدی روی مراقبت مو",
      message: "ده درصد تخفیف روی شامپو، نرم‌کننده و ماسک مو.",
      type: "PERCENT",
      scope: "CATEGORIES",
      automatic: true,
      stackable: true,
      priority: 3,
      value: 10,
      maxDiscount: 120_000,
      isActive: true,
      startsAt: new Date(Date.now() - 3 * 86400000),
      endsAt: new Date(Date.now() + 14 * 86400000),
    },
  });
  await prisma.promotionTargetCategory.create({
    data: { promotionId: hairPromotion.id, categoryId: categories.get("hair")!.id },
  });

  await prisma.article.createMany({
    data: articleSeeds.map((a, index) => ({
      ...a,
      isPublished: true,
      publishedAt: new Date(Date.now() - (index + 1) * 7 * 86400000),
    })),
  });

  await prisma.banner.createMany({
    data: [
      {
        title: "زیبایی، هر روز تازه.",
        subtitle: "مراقبت روشن و ساده برای پوست، مو و بدن؛ ساخته‌شده برای تکرار روزانه.",
        imageUrl: "/images/editorial/hero-still.jpg",
        href: "/shop",
        placement: "home",
        sortOrder: 0,
        isActive: true,
      },
      {
        title: "روتین شب، سه قدم",
        subtitle: "پاک‌سازی، آبرسانی، و کمی روغن گل رز.",
        imageUrl: "/images/editorial/oil-rosemary.jpg",
        href: "/collections/ritual",
        placement: "home",
        sortOrder: 1,
        isActive: true,
      },
    ],
  });

  await prisma.page.createMany({ data: pageSeeds.map((p) => ({ ...p, isPublished: true })) });

  const settings: Record<string, string> = {
    "store.name": "AZIN",
    "store.slogan": "زیبایی، هر روز تازه.",
    "store.description": "خانهٔ مراقبت پوست و زیبایی آذین؛ فرمول‌های ساده، شفاف و قابل تکرار.",
    "store.email": "hello@azin.example",
    "store.phone": "۰۲۱-۰۰۰۰۰۰۰۰",
    "store.address": "تهران، خیابان ولیعصر، پلاک ۱۲ (نمایشی)",
    "store.instagram": "https://instagram.com/azin.example",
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
    "seo.title": "آذین | مراقبت پوست، هر روز تازه.",
    "seo.description": "آذین، خانهٔ مراقبت پوست و زیبایی: سرم، مرطوب‌کننده، ضدآفتاب، مراقبت مو و آرایش با فرمول‌های روشن، ساده و قابل تکرار.",
  };
  await prisma.storeSetting.createMany({ data: Object.entries(settings).map(([key, value]) => ({ key, value })) });

  await prisma.newsletterSubscriber.createMany({
    data: [{ email: "newsletter@example.com" }, { email: "hello@example.com" }],
  });

  // Demo orders so the dashboard has real records (all labelled as demonstration data).
  const orderPlans = [
    { email: "sara@example.com", userId: sara.id, status: "DELIVERED" as const, daysAgo: 9, items: [["serum-vitamin-c", 1], ["cream-ceramide", 1]], coupon: "AZIN10" },
    { email: "nika@example.com", userId: nika.id, status: "SHIPPED" as const, daysAgo: 6, items: [["sunscreen", 2], ["micellar", 1]] },
    { email: "reza@example.com", userId: reza.id, status: "PROCESSING" as const, daysAgo: 3, items: [["perfume", 1]] },
    { email: "sara@example.com", userId: sara.id, status: "AWAITING_PAYMENT" as const, daysAgo: 1, items: [["facial-oil", 1], ["lip-balm", 2]] },
    { email: "nika@example.com", userId: nika.id, status: "PAID" as const, daysAgo: 2, items: [["hair-mask", 1], ["conditioner", 1], ["shampoo", 1]], coupon: "WELCOME150" },
    { email: "guest@example.com", userId: null, status: "CANCELLED" as const, daysAgo: 8, items: [["foundation", 1]] },
  ];

  let orderIndex = 0;
  for (const plan of orderPlans) {
    orderIndex += 1;
    const createdAt = new Date(Date.now() - plan.daysAgo * 86400000);
    const items = plan.items.map(([slug, qty]) => {
      const p = createdProducts.get(String(slug))!;
      const full = products.find((x) => x.slug === slug)!;
      const variant = p.variants[0];
      return {
        productId: p.id,
        variantId: variant.id,
        productName: full.name,
        variantName: variant.name,
        sku: `AZ-${String(slug).toUpperCase().replace(/-/g, "").slice(0, 12)}-1`,
        imageUrl: `/images/products/${slug}.jpg`,
        unitPrice: variant.price,
        quantity: Number(qty),
        lineTotal: variant.price * Number(qty),
      };
    });
    const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const coupon = plan.coupon ? coupons.find((c) => c.code === plan.coupon) : undefined;
    let discount = 0;
    if (coupon) {
      discount = coupon.type === "PERCENT" ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
    }
    const shipping = subtotal >= 1_500_000 ? 0 : 49_000;
    const total = Math.max(0, subtotal - discount + shipping);
    const paid = ["PAID", "PROCESSING", "SHIPPED", "DELIVERED", "REFUNDED"].includes(plan.status);

    const order = await prisma.order.create({
      data: {
        number: `AZ-1405-${1000 + orderIndex}`,
        userId: plan.userId,
        email: plan.email,
        status: plan.status,
        subtotal,
        discount,
        shipping,
        tax: 0,
        total,
        couponId: coupon?.id,
        shippingName: "سارا محمدی",
        shippingPhone: "۰۹۱۲۱۱۱۲۲۳۳",
        shippingProvince: "تهران",
        shippingCity: "تهران",
        shippingPostal: "1968763411",
        shippingLine: "خیابان ولیعصر، کوچهٔ بهار، پلاک ۱۲",
        createdAt,
        paidAt: paid ? createdAt : null,
        items: { create: items },
        events: {
          create: [
            { status: "PENDING", note: "سفارش ایجاد شد", createdAt },
            ...(paid ? [{ status: "PAID" as const, note: "پرداخت شبیه‌سازی‌شده تأیید شد", createdAt }] : []),
            ...(plan.status !== "AWAITING_PAYMENT" ? [{ status: plan.status, note: "به‌روزرسانی نمایشی وضعیت", createdAt }] : []),
          ],
        },
        ...(coupon
          ? {
              redemptions: {
                create: { couponId: coupon.id, userId: plan.userId, createdAt },
              },
            }
          : {}),
      },
    });

    if (paid) {
      await prisma.payment.create({
        data: {
          orderId: order.id,
          provider: "simulated",
          status: "PAID",
          amount: total,
          reference: `SIM-${order.number}`,
          simulated: true,
          createdAt,
          paidAt: createdAt,
        },
      });
    } else {
      await prisma.payment.create({
        data: {
          orderId: order.id,
          provider: "simulated",
          status: "PENDING",
          amount: total,
          reference: `SIM-${order.number}`,
          simulated: true,
          createdAt,
        },
      });
    }

    if (coupon) {
      await prisma.coupon.update({ where: { id: coupon.id }, data: { usedCount: { increment: 1 } } });
    }
  }

  await prisma.auditLog.createMany({
    data: [
      { actorId: admin.id, action: "seed", entity: "store", entityId: null, meta: { note: "دادهٔ نمایشی اولیه" }, createdAt: new Date(Date.now() - 2 * 86400000) },
      { actorId: admin.id, action: "promotion.create", entity: "promotion", entityId: "campaign-light", meta: { title: "کمپین نور" }, createdAt: new Date(Date.now() - 2 * 86400000) },
      { actorId: admin.id, action: "product.update", entity: "product", entityId: "serum-vitamin-c", meta: { name: "سرم روشن‌کننده" }, createdAt: new Date(Date.now() - 3 * 86400000) },
      { actorId: admin.id, action: "order.status", entity: "order", entityId: "AZ-1405-1003", meta: { from: "PAID", to: "PROCESSING" }, createdAt: new Date(Date.now() - 2 * 86400000) },
      { actorId: admin.id, action: "inventory.adjust", entity: "variant", entityId: "AZ-PERFUME-2", meta: { note: "اصلاح شمارش" }, createdAt: new Date(Date.now() - 86400000) },
    ],
  });

  console.log(`Seeded ${products.length} products, ${userSeeds.length} users, ${orderPlans.length} demo orders.`);
  if (!IS_PRODUCTION) console.log(`Demo admin: ${ADMIN_EMAIL} / ${DEMO_PASSWORD}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
