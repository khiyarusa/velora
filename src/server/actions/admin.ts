"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { normalizePersian, slugify, toLatinDigits } from "@/lib/text";
import { canTransition, type OrderStatusValue } from "@/lib/orders";
import { recomputeProductRating } from "@/lib/reviews";

export type AdminState = { ok?: boolean; error?: string; success?: string } | null;

const money = z.coerce.number().int().min(0).max(1_000_000_000);
const optionalMoney = z.union([z.coerce.number().int().min(0).max(1_000_000_000), z.literal(""), z.null()]).optional();

const variantSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "نام تنوع لازم است.").max(80),
  sku: z.string().trim().min(2, "SKU لازم است.").max(80),
  price: money,
  compareAtPrice: optionalMoney,
  stock: z.coerce.number().int().min(0).max(1_000_000),
  isActive: z.boolean().optional().default(true),
});

const imageSchema = z.object({
  url: z.string().trim().min(1, "نشانی تصویر لازم است.").max(500),
  alt: z.string().trim().min(1, "متن جایگزین تصویر لازم است.").max(160),
});

const ingredientSchema = z.object({
  name: z.string().trim().min(1).max(120),
  note: z.string().trim().max(120).optional().nullable(),
});

const attributeSchema = z.object({
  label: z.string().trim().min(1).max(80),
  value: z.string().trim().min(1).max(180),
});

const productSchema = z.object({
  name: z.string().trim().min(2, "نام محصول لازم است.").max(160),
  slug: z.string().trim().max(160).optional(),
  subtitle: z.string().trim().max(220).optional(),
  description: z.string().trim().min(20, "توضیح محصول باید کامل باشد.").max(4000),
  howToUse: z.string().trim().max(2000).optional(),
  ingredientsText: z.string().trim().max(2000).optional(),
  warnings: z.string().trim().max(2000).optional(),
  manufacturer: z.string().trim().max(160).optional(),
  countryOfOrigin: z.string().trim().max(80).optional(),
  categoryId: z.string().min(1, "دسته‌بندی را انتخاب کنید."),
  brandId: z.string().min(1, "برند را انتخاب کنید."),
  purposes: z.string().trim().max(500).optional(),
  seoTitle: z.string().trim().max(160).optional(),
  seoDescription: z.string().trim().max(300).optional(),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  skinTypes: z.array(z.enum(["ALL", "NORMAL", "DRY", "OILY", "COMBINATION", "SENSITIVE"])).max(6),
  hairTypes: z.array(z.enum(["ALL", "NORMAL", "DRY", "OILY", "COLORED", "CURLY"])).max(6),
  collectionIds: z.array(z.string()).max(30),
});

function parseJson<T>(value: FormDataEntryValue | null, schema: z.ZodType<T>, label: string): T {
  let parsed: unknown;
  try {
    parsed = JSON.parse(String(value ?? "[]"));
  } catch {
    throw new Error(`${label} معتبر نیست.`);
  }
  const result = schema.safeParse(parsed);
  if (!result.success) throw new Error(result.error.issues[0]?.message ?? `${label} معتبر نیست.`);
  return result.data;
}

function emptyToNull(value: unknown): string | null {
  const text = String(value ?? "").trim();
  return text ? text : null;
}

export async function saveProductAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");

  let variants;
  let images;
  let ingredients;
  let attributes;
  try {
    variants = parseJson(formData.get("variants"), z.array(variantSchema).min(1, "حداقل یک تنوع لازم است.").max(60), "تنوع‌ها");
    images = parseJson(formData.get("images"), z.array(imageSchema).min(1, "حداقل یک تصویر لازم است.").max(20), "تصاویر");
    ingredients = parseJson(formData.get("ingredients"), z.array(ingredientSchema).max(50), "ترکیبات");
    attributes = parseJson(formData.get("attributes"), z.array(attributeSchema).max(50), "مشخصات");
  } catch (error) {
    return { error: error instanceof Error ? error.message : "داده‌های فرم معتبر نیست." };
  }

  const parsed = productSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    subtitle: formData.get("subtitle"),
    description: formData.get("description"),
    howToUse: formData.get("howToUse"),
    ingredientsText: formData.get("ingredientsText"),
    warnings: formData.get("warnings"),
    manufacturer: formData.get("manufacturer"),
    countryOfOrigin: formData.get("countryOfOrigin"),
    categoryId: formData.get("categoryId"),
    brandId: formData.get("brandId"),
    purposes: formData.get("purposes"),
    seoTitle: formData.get("seoTitle"),
    seoDescription: formData.get("seoDescription"),
    isActive: formData.get("isActive") === "on",
    isFeatured: formData.get("isFeatured") === "on",
    skinTypes: formData.getAll("skinTypes").map(String),
    hairTypes: formData.getAll("hairTypes").map(String),
    collectionIds: formData.getAll("collectionIds").map(String),
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "اطلاعات محصول معتبر نیست." };

  const slug = (parsed.data.slug || slugify(parsed.data.name)).replace(/\s+/g, "-");
  const skus = variants.map((variant) => variant.sku);
  if (new Set(skus).size !== skus.length) return { error: "SKU تنوع‌ها باید یکتا باشد." };

  const duplicateSku = await db.productVariant.findFirst({
    where: { sku: { in: skus }, ...(id ? { productId: { not: id } } : {}) },
    select: { sku: true },
  });
  if (duplicateSku) return { error: `SKU «${duplicateSku.sku}» قبلاً استفاده شده است.` };

  const duplicateSlug = await db.product.findFirst({ where: { slug, ...(id ? { id: { not: id } } : {}) }, select: { id: true } });
  if (duplicateSlug && !id) return { error: "این نامک قبلاً استفاده شده است." };
  const finalSlug = duplicateSlug && id ? `${slug}-${Date.now().toString().slice(-4)}` : slug;

  const [category, brand] = await Promise.all([
    db.category.findUnique({ where: { id: parsed.data.categoryId }, select: { name: true } }),
    db.brand.findUnique({ where: { id: parsed.data.brandId }, select: { name: true } }),
  ]);
  if (!category || !brand) return { error: "دسته‌بندی یا برند انتخاب‌شده معتبر نیست." };

  const purposes = (parsed.data.purposes ?? "").split(/[,،]/).map((item) => item.trim()).filter(Boolean);
  const basePrice = Math.min(...variants.map((variant) => variant.price));
  const compareAtPrice = variants[0]?.compareAtPrice ? Number(variants[0].compareAtPrice) : null;
  const searchText = normalizePersian(
    [parsed.data.name, parsed.data.subtitle, parsed.data.description, parsed.data.ingredientsText, purposes.join(" "), category.name, brand.name].filter(Boolean).join(" "),
  );

  try {
    await db.$transaction(async (tx) => {
      const data = {
        name: parsed.data.name,
        slug: finalSlug,
        subtitle: emptyToNull(parsed.data.subtitle),
        description: parsed.data.description,
        howToUse: emptyToNull(parsed.data.howToUse),
        ingredientsText: emptyToNull(parsed.data.ingredientsText),
        warnings: emptyToNull(parsed.data.warnings),
        manufacturer: emptyToNull(parsed.data.manufacturer),
        countryOfOrigin: emptyToNull(parsed.data.countryOfOrigin),
        basePrice,
        compareAtPrice,
        categoryId: parsed.data.categoryId,
        brandId: parsed.data.brandId,
        purposes,
        searchText,
        isActive: parsed.data.isActive,
        isFeatured: parsed.data.isFeatured,
        seoTitle: emptyToNull(parsed.data.seoTitle),
        seoDescription: emptyToNull(parsed.data.seoDescription),
        skinTypes: parsed.data.skinTypes,
        hairTypes: parsed.data.hairTypes,
      };

      let productId = id;
      if (id) {
        const exists = await tx.product.findUnique({ where: { id }, select: { id: true } });
        if (!exists) throw new Error("محصول پیدا نشد.");
        await tx.product.update({ where: { id }, data });
      } else {
        const created = await tx.product.create({ data });
        productId = created.id;
      }

      await tx.productImage.deleteMany({ where: { productId } });
      await tx.productImage.createMany({ data: images.map((image, index) => ({ productId, ...image, sortOrder: index })) });
      await tx.productIngredient.deleteMany({ where: { productId } });
      await tx.productIngredient.createMany({ data: ingredients.map((ingredient, index) => ({ productId, ...ingredient, sortOrder: index })) });
      await tx.productAttribute.deleteMany({ where: { productId } });
      await tx.productAttribute.createMany({ data: attributes.map((attribute, index) => ({ productId, ...attribute, sortOrder: index })) });

      const keepIds = variants.map((variant) => variant.id).filter((value): value is string => Boolean(value));
      await tx.productVariant.deleteMany({ where: { productId, ...(keepIds.length ? { id: { notIn: keepIds } } : {}) } });
      for (let index = 0; index < variants.length; index += 1) {
        const variant = variants[index];
        const variantData = {
          name: variant.name,
          sku: variant.sku,
          price: variant.price,
          compareAtPrice: variant.compareAtPrice ? Number(variant.compareAtPrice) : null,
          stock: variant.stock,
          isActive: variant.isActive ?? true,
          sortOrder: index,
        };
        if (variant.id) {
          await tx.productVariant.update({ where: { id: variant.id }, data: variantData });
        } else {
          await tx.productVariant.create({ data: { ...variantData, productId } });
        }
      }

      await tx.product.update({
        where: { id: productId },
        data: { collections: { set: parsed.data.collectionIds.map((collectionId) => ({ id: collectionId })) } },
      });

      await tx.auditLog.create({
        data: { actorId: admin.id, action: id ? "product.update" : "product.create", entity: "product", entityId: productId, meta: { name: parsed.data.name } },
      });
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "ذخیرهٔ محصول ممکن نشد." };
  }

  revalidatePath("/", "layout");
  revalidatePath("/admin/products");
  redirect(`/admin/products?save=${id ? "updated" : "created"}`);
}

export async function archiveProductAction(id: string): Promise<AdminState> {
  const admin = await requireAdmin();
  const product = await db.product.findUnique({ where: { id }, select: { isActive: true, name: true } });
  if (!product) return { ok: false, error: "محصول پیدا نشد." };
  await db.product.update({ where: { id }, data: { isActive: !product.isActive } });
  await db.auditLog.create({ data: { actorId: admin.id, action: "product.archive", entity: "product", entityId: id, meta: { active: !product.isActive } } });
  revalidatePath("/admin/products");
  revalidatePath("/", "layout");
  return { ok: true };
}

/* Categories, brands and collections use simple progressive forms. */

export async function saveCategoryAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim() || (name ? slugify(name) : "");
  const description = emptyToNull(formData.get("description"));
  const imageUrl = emptyToNull(formData.get("imageUrl"));
  const sortOrder = Number(toLatinDigits(String(formData.get("sortOrder") ?? "0"))) || 0;
  if (!name || !slug) redirect(`/admin/categories?error=${encodeURIComponent("نام و نامک لازم است.")}`);

  try {
    if (id) {
      await db.category.update({ where: { id }, data: { name, slug, description, imageUrl, sortOrder, isActive: formData.get("isActive") === "on" } });
    } else {
      await db.category.create({ data: { name, slug, description, imageUrl, sortOrder, isActive: formData.get("isActive") === "on" } });
    }
    await db.auditLog.create({ data: { actorId: admin.id, action: id ? "category.update" : "category.create", entity: "category", entityId: id || slug, meta: { name } } });
  } catch {
    redirect(`/admin/categories?error=${encodeURIComponent("ذخیرهٔ دسته‌بندی ممکن نشد. نامک تکراری است؟")}`);
  }
  revalidatePath("/", "layout");
  revalidatePath("/admin/categories");
  redirect("/admin/categories?saved=1");
}

export async function deleteCategoryAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const count = await db.product.count({ where: { categoryId: id } });
  if (count > 0) redirect(`/admin/categories?error=${encodeURIComponent("این دسته‌بندی محصول دارد و حذف نمی‌شود. غیرفعالش کنید.")}`);
  await db.category.delete({ where: { id } });
  revalidatePath("/admin/categories");
  redirect("/admin/categories?deleted=1");
}

export async function saveBrandAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim() || (name ? slugify(name) : "");
  if (!name || !slug) redirect(`/admin/brands?error=${encodeURIComponent("نام و نامک لازم است.")}`);
  try {
    if (id) {
      await db.brand.update({ where: { id }, data: { name, slug, description: emptyToNull(formData.get("description")), country: emptyToNull(formData.get("country")), isActive: formData.get("isActive") === "on" } });
    } else {
      await db.brand.create({ data: { name, slug, description: emptyToNull(formData.get("description")), country: emptyToNull(formData.get("country")), isActive: formData.get("isActive") === "on" } });
    }
    await db.auditLog.create({ data: { actorId: admin.id, action: id ? "brand.update" : "brand.create", entity: "brand", entityId: id || slug, meta: { name } } });
  } catch {
    redirect(`/admin/brands?error=${encodeURIComponent("ذخیرهٔ برند ممکن نشد. نامک تکراری است؟")}`);
  }
  revalidatePath("/", "layout");
  revalidatePath("/admin/brands");
  redirect("/admin/brands?saved=1");
}

export async function deleteBrandAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const count = await db.product.count({ where: { brandId: id } });
  if (count > 0) redirect(`/admin/brands?error=${encodeURIComponent("این برند محصول دارد و حذف نمی‌شود. غیرفعالش کنید.")}`);
  await db.brand.delete({ where: { id } });
  revalidatePath("/admin/brands");
  redirect("/admin/brands?deleted=1");
}

export async function saveCollectionAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim() || (title ? slugify(title) : "");
  const kind = String(formData.get("kind") ?? "CONCERN");
  if (!title || !slug) redirect(`/admin/collections?error=${encodeURIComponent("عنوان و نامک لازم است.")}`);
  const data = {
    title,
    slug,
    description: emptyToNull(formData.get("description")),
    imageUrl: emptyToNull(formData.get("imageUrl")),
    kind: kind as "CONCERN" | "ROUTINE" | "EDITORIAL",
    sortOrder: Number(toLatinDigits(String(formData.get("sortOrder") ?? "0"))) || 0,
    isActive: formData.get("isActive") === "on",
  };
  try {
    if (id) await db.collection.update({ where: { id }, data });
    else await db.collection.create({ data });
    await db.auditLog.create({ data: { actorId: admin.id, action: id ? "collection.update" : "collection.create", entity: "collection", entityId: id || slug, meta: { title } } });
  } catch {
    redirect(`/admin/collections?error=${encodeURIComponent("ذخیرهٔ کالکسیون ممکن نشد. نامک تکراری است؟")}`);
  }
  revalidatePath("/", "layout");
  revalidatePath("/admin/collections");
  redirect("/admin/collections?saved=1");
}

export async function deleteCollectionAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  await db.collection.delete({ where: { id } });
  revalidatePath("/admin/collections");
  redirect("/admin/collections?deleted=1");
}

/* Orders */

export async function updateOrderStatusAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const next = String(formData.get("status") ?? "") as OrderStatusValue;

  const order = await db.order.findUnique({
    where: { id },
    include: { items: true, payments: true },
  });
  if (!order) return { error: "سفارش پیدا نشد." };
  if (!canTransition(order.status as OrderStatusValue, next)) {
    return { error: `تغییر وضعیت از «${order.status}» به «${next}» مجاز نیست.` };
  }

  const wasPaid = ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"].includes(order.status);
  const restoring = ["CANCELLED", "REFUNDED"].includes(next) && wasPaid;

  try {
    await db.$transaction(async (tx) => {
      if (next === "PAID" && !wasPaid) {
        for (const item of order.items) {
          if (!item.variantId) continue;
          const variant = await tx.productVariant.findUnique({ where: { id: item.variantId } });
          if (!variant || variant.stock < item.quantity) throw new Error(`موجودی «${item.productName}» کافی نیست.`);
        }
        for (const item of order.items) {
          if (!item.variantId) continue;
          await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { decrement: item.quantity } } });
          await tx.inventoryMovement.create({ data: { variantId: item.variantId, delta: -item.quantity, reason: "admin.paid", orderId: order.id, actorId: admin.id } });
        }
        await tx.payment.updateMany({ where: { orderId: order.id }, data: { status: "PAID", paidAt: new Date() } });
        await tx.order.update({ where: { id }, data: { paidAt: new Date() } });
        if (order.couponId) {
          const redemption = await tx.couponRedemption.findUnique({ where: { orderId: order.id } });
          if (!redemption) {
            await tx.couponRedemption.create({ data: { couponId: order.couponId, orderId: order.id, userId: order.userId } });
            await tx.coupon.update({ where: { id: order.couponId }, data: { usedCount: { increment: 1 } } });
          }
        }
      }

      if (restoring) {
        for (const item of order.items) {
          if (!item.variantId) continue;
          await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } });
          await tx.inventoryMovement.create({ data: { variantId: item.variantId, delta: item.quantity, reason: next === "REFUNDED" ? "admin.refund" : "admin.cancel", orderId: order.id, actorId: admin.id } });
        }
        await tx.payment.updateMany({ where: { orderId: order.id }, data: { status: "REFUNDED" } });
        if (order.couponId) {
          const redemption = await tx.couponRedemption.findUnique({ where: { orderId: order.id } });
          if (redemption) {
            await tx.couponRedemption.delete({ where: { id: redemption.id } });
            await tx.coupon.update({ where: { id: order.couponId }, data: { usedCount: { decrement: 1 } } });
          }
        }
      }

      await tx.order.update({ where: { id }, data: { status: next } });
      await tx.orderEvent.create({ data: { orderId: order.id, status: next, note: `تغییر وضعیت توسط مدیر`, actorId: admin.id } });
      await tx.auditLog.create({ data: { actorId: admin.id, action: "order.status", entity: "order", entityId: order.number, meta: { from: order.status, to: next } } });
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "تغییر وضعیت ممکن نشد." };
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${id}`);
  revalidatePath("/account/orders");
  revalidatePath(`/order/${order.publicToken}`);
  return { ok: true, success: "وضعیت سفارش به‌روزرسانی شد." };
}

/* Customers */

export async function toggleCustomerAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const user = await db.user.findUnique({ where: { id } });
  if (!user || user.role === "ADMIN") redirect(`/admin/customers?error=${encodeURIComponent("این کاربر قابل تغییر نیست.")}`);
  await db.user.update({ where: { id }, data: { isActive: !user.isActive } });
  await db.session.deleteMany({ where: { userId: id } });
  await db.auditLog.create({ data: { actorId: admin.id, action: "customer.status", entity: "user", entityId: id, meta: { active: !user.isActive } } });
  revalidatePath("/admin/customers");
  redirect("/admin/customers?saved=1");
}

/* Coupons */

export async function saveCouponAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  const description = emptyToNull(formData.get("description"));
  const type = String(formData.get("type") ?? "PERCENT") as "PERCENT" | "FIXED";
  const value = Math.max(0, Number(toLatinDigits(String(formData.get("value") ?? "0"))) || 0);
  const minSubtotal = Math.max(0, Number(toLatinDigits(String(formData.get("minSubtotal") ?? "0"))) || 0);
  const maxUsesRaw = String(formData.get("maxUses") ?? "").trim();
  const maxUses = maxUsesRaw ? Math.max(1, Number(toLatinDigits(maxUsesRaw))) : null;
  const perUserRaw = String(formData.get("perUserLimit") ?? "").trim();
  const perUserLimit = perUserRaw ? Math.max(1, Number(toLatinDigits(perUserRaw))) : null;
  const startsAtRaw = String(formData.get("startsAt") ?? "").trim();
  const endsAtRaw = String(formData.get("endsAt") ?? "").trim();
  const startsAt = startsAtRaw ? new Date(startsAtRaw) : null;
  const endsAt = endsAtRaw ? new Date(endsAtRaw) : null;

  if (!/^[A-Z0-9_-]{3,40}$/.test(code)) redirect(`/admin/coupons?error=${encodeURIComponent("کد باید ۳ تا ۴۰ کاراکتر لاتین باشد.")}`);
  if (type === "PERCENT" && (value < 1 || value > 100)) redirect(`/admin/coupons?error=${encodeURIComponent("درصد تخفیف باید بین ۱ تا ۱۰۰ باشد.")}`);

  const data = {
    code,
    description,
    type,
    value,
    minSubtotal,
    maxUses,
    perUserLimit,
    startsAt,
    endsAt,
    isActive: formData.get("isActive") === "on",
  };
  try {
    if (id) await db.coupon.update({ where: { id }, data });
    else await db.coupon.create({ data });
    await db.auditLog.create({ data: { actorId: admin.id, action: id ? "coupon.update" : "coupon.create", entity: "coupon", entityId: code, meta: { type, value } } });
  } catch {
    redirect(`/admin/coupons?error=${encodeURIComponent("ذخیرهٔ کد ممکن نشد. کد تکراری است؟")}`);
  }
  revalidatePath("/admin/coupons");
  redirect("/admin/coupons?saved=1");
}

export async function toggleCouponAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const coupon = await db.coupon.findUnique({ where: { id } });
  if (!coupon) redirect(`/admin/coupons?error=${encodeURIComponent("کد پیدا نشد.")}`);
  await db.coupon.update({ where: { id }, data: { isActive: !coupon.isActive } });
  revalidatePath("/admin/coupons");
  redirect("/admin/coupons?saved=1");
}

/* Reviews */

export async function moderateReviewAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const action = String(formData.get("action") ?? "approve");
  const review = await db.review.findUnique({ where: { id } });
  if (!review) redirect(`/admin/reviews?error=${encodeURIComponent("دیدگاه پیدا نشد.")}`);

  if (action === "delete") {
    await db.review.delete({ where: { id } });
  } else {
    await db.review.update({ where: { id }, data: { isApproved: action === "approve" } });
  }
  await recomputeProductRating(review.productId);
  await db.auditLog.create({ data: { actorId: admin.id, action: `review.${action}`, entity: "review", entityId: id } });
  revalidatePath("/admin/reviews");
  revalidatePath("/", "layout");
  redirect("/admin/reviews?saved=1");
}

/* Content */

export async function saveBannerAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const data = {
    title: String(formData.get("title") ?? "").trim(),
    subtitle: emptyToNull(formData.get("subtitle")),
    imageUrl: String(formData.get("imageUrl") ?? "").trim(),
    href: String(formData.get("href") ?? "/shop").trim() || "/shop",
    placement: String(formData.get("placement") ?? "home").trim() || "home",
    sortOrder: Number(toLatinDigits(String(formData.get("sortOrder") ?? "0"))) || 0,
    isActive: formData.get("isActive") === "on",
  };
  if (!data.title || !data.imageUrl) redirect(`/admin/content?error=${encodeURIComponent("عنوان و تصویر بنر لازم است.")}`);
  if (id) await db.banner.update({ where: { id }, data });
  else await db.banner.create({ data });
  await db.auditLog.create({ data: { actorId: admin.id, action: id ? "banner.update" : "banner.create", entity: "banner", entityId: id || data.title } });
  revalidatePath("/", "layout");
  revalidatePath("/admin/content");
  redirect("/admin/content?saved=1");
}

export async function deleteBannerAction(formData: FormData) {
  await requireAdmin();
  await db.banner.delete({ where: { id: String(formData.get("id") ?? "") } });
  revalidatePath("/", "layout");
  revalidatePath("/admin/content");
  redirect("/admin/content?saved=1");
}

export async function saveArticleAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim() || (title ? slugify(title) : "");
  const isPublished = formData.get("isPublished") === "on";
  const data = {
    title,
    slug,
    excerpt: String(formData.get("excerpt") ?? "").trim(),
    body: String(formData.get("body") ?? "").trim(),
    coverImage: emptyToNull(formData.get("coverImage")),
    author: String(formData.get("author") ?? "تیم VELORA").trim() || "تیم VELORA",
    isPublished,
    publishedAt: isPublished ? new Date() : null,
  };
  if (!title || !slug || !data.excerpt || !data.body) redirect(`/admin/content?error=${encodeURIComponent("عنوان، نامک، خلاصه و متن مقاله لازم است.")}`);
  if (id) await db.article.update({ where: { id }, data });
  else await db.article.create({ data });
  await db.auditLog.create({ data: { actorId: admin.id, action: id ? "article.update" : "article.create", entity: "article", entityId: id || slug } });
  revalidatePath("/journal");
  revalidatePath("/admin/content");
  redirect("/admin/content?saved=1");
}

export async function deleteArticleAction(formData: FormData) {
  await requireAdmin();
  await db.article.delete({ where: { id: String(formData.get("id") ?? "") } });
  revalidatePath("/journal");
  revalidatePath("/admin/content");
  redirect("/admin/content?saved=1");
}

export async function savePageAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  if (!title || !slug || !body) redirect(`/admin/content?error=${encodeURIComponent("عنوان، نامک و متن صفحه لازم است.")}`);
  const data = { title, slug, body, isPublished: formData.get("isPublished") === "on" };
  if (id) await db.page.update({ where: { id }, data });
  else await db.page.create({ data });
  await db.auditLog.create({ data: { actorId: admin.id, action: id ? "page.update" : "page.create", entity: "page", entityId: id || slug } });
  revalidatePath("/", "layout");
  revalidatePath("/admin/content");
  redirect("/admin/content?saved=1");
}

export async function deletePageAction(formData: FormData) {
  await requireAdmin();
  await db.page.delete({ where: { id: String(formData.get("id") ?? "") } });
  revalidatePath("/", "layout");
  revalidatePath("/admin/content");
  redirect("/admin/content?saved=1");
}

/* Settings */

const SETTING_KEYS = [
  "store.name", "store.slogan", "store.description", "store.email", "store.phone", "store.address",
  "store.instagram", "store.telegram", "store.hours", "store.announcement",
  "shipping.standard", "shipping.express", "shipping.freeThreshold", "shipping.standardDays", "shipping.expressDays",
  "tax.rate", "currency.code", "currency.label", "currency.symbol", "returns.days",
] as const;

export async function saveSettingsAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  await db.$transaction(
    SETTING_KEYS.map((key) =>
      db.storeSetting.upsert({
        where: { key },
        update: { value: String(formData.get(key) ?? "") },
        create: { key, value: String(formData.get(key) ?? "") },
      }),
    ),
  );
  await db.auditLog.create({ data: { actorId: admin.id, action: "settings.update", entity: "store", entityId: null } });
  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");
  return { ok: true, success: "تنظیمات ذخیره شد." };
}
