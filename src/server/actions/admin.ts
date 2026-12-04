"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { normalizePersian, slugify, toLatinDigits } from "@/lib/text";
import { canTransition, type OrderStatusValue } from "@/lib/orders";
import { recomputeProductRating } from "@/lib/reviews";
import { adminPath } from "@/lib/admin-path";

export type AdminState = { ok?: boolean; error?: string; success?: string; redirect?: string } | null;

const money = z.coerce.number().int().min(0).max(1_000_000_000);
const optionalMoney = z.union([z.coerce.number().int().min(0).max(1_000_000_000), z.literal(""), z.null()]).optional();

const variantSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "نام تنوع لازم است.").max(80),
  sku: z.string().trim().min(2, "SKU لازم است.").max(80),
  price: money,
  compareAtPrice: optionalMoney,
  stock: z.coerce.number().int().min(0).max(1_000_000),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  isActive: z.boolean().optional().default(true),
});

const imageSchema = z.object({
  url: z.string().trim().min(1, "نشانی تصویر لازم است.").max(500).regex(/^\/(images|uploads)\//, "تصویر باید از مسیر داخلی /images یا /uploads باشد."),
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
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).default("ACTIVE"),
  barcode: z.string().trim().max(80).optional(),
  lowStockThreshold: z.coerce.number().int().min(0).max(100000).default(5),
  tags: z.string().trim().max(500).optional(),
  isFeatured: z.boolean().default(false),
  skinTypes: z.array(z.enum(["ALL", "NORMAL", "DRY", "OILY", "COMBINATION", "SENSITIVE"])).max(6),
  hairTypes: z.array(z.enum(["ALL", "NORMAL", "DRY", "OILY", "COLORED", "CURLY"])).max(6),
  collectionIds: z.array(z.string()).max(30),
  labelIds: z.array(z.string()).max(20),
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
    status: formData.get("status") || "ACTIVE",
    barcode: formData.get("barcode"),
    lowStockThreshold: formData.get("lowStockThreshold") || 5,
    tags: formData.get("tags"),
    isFeatured: formData.get("isFeatured") === "on",
    skinTypes: formData.getAll("skinTypes").map(String),
    hairTypes: formData.getAll("hairTypes").map(String),
    collectionIds: formData.getAll("collectionIds").map(String),
    labelIds: formData.getAll("labelIds").map(String),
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
  const tags = (parsed.data.tags ?? "").split(/[,،]/).map((item) => item.trim()).filter(Boolean);
  const basePrice = Math.min(...variants.map((variant) => variant.price));
  const compareAtPrice = variants[0]?.compareAtPrice ? Number(variants[0].compareAtPrice) : null;
  const searchText = normalizePersian(
    [parsed.data.name, parsed.data.subtitle, parsed.data.description, parsed.data.ingredientsText, purposes.join(" "), tags.join(" "), category.name, brand.name].filter(Boolean).join(" "),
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
        tags,
        searchText,
        status: parsed.data.status,
        isActive: parsed.data.status === "ACTIVE",
        isFeatured: parsed.data.isFeatured,
        barcode: emptyToNull(parsed.data.barcode),
        lowStockThreshold: parsed.data.lowStockThreshold,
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
          imageUrl: variant.imageUrl || null,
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
      await tx.productLabelAssignment.deleteMany({ where: { productId } });
      if (parsed.data.labelIds.length) {
        await tx.productLabelAssignment.createMany({
          data: parsed.data.labelIds.map((labelId) => ({ productId, labelId })),
          skipDuplicates: true,
        });
      }

      await tx.auditLog.create({
        data: { actorId: admin.id, action: id ? "product.update" : "product.create", entity: "product", entityId: productId, meta: { name: parsed.data.name } },
      });
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "ذخیرهٔ محصول ممکن نشد." };
  }

  revalidatePath("/", "layout");
  revalidatePath("/admin/products");
  return { ok: true, success: id ? "محصول به‌روزرسانی شد." : "محصول ساخته شد.", redirect: adminPath(`/products?save=${id ? "updated" : "created"}`) };
}

export async function archiveProductAction(id: string): Promise<AdminState> {
  const admin = await requireAdmin();
  const product = await db.product.findUnique({ where: { id }, select: { status: true, name: true } });
  if (!product) return { ok: false, error: "محصول پیدا نشد." };
  const nextStatus = product.status === "ARCHIVED" ? "ACTIVE" : "ARCHIVED";
  await db.product.update({ where: { id }, data: { status: nextStatus, isActive: nextStatus === "ACTIVE" } });
  await db.auditLog.create({ data: { actorId: admin.id, action: "product.archive", entity: "product", entityId: id, meta: { status: nextStatus } } });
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
  const parentId = emptyToNull(formData.get("parentId"));
  const sortOrder = Number(toLatinDigits(String(formData.get("sortOrder") ?? "0"))) || 0;
  if (!name || !slug) redirect(adminPath(`/categories?error=${encodeURIComponent("نام و نامک لازم است.")}`));
  if (id && parentId === id) redirect(adminPath(`/categories?error=${encodeURIComponent("دسته‌بندی نمی‌تواند والد خودش باشد.")}`));
  if (id && parentId) {
    let cursor: string | null = parentId;
    for (let depth = 0; depth < 10 && cursor; depth += 1) {
      const parent: { parentId: string | null } | null = await db.category.findUnique({ where: { id: cursor }, select: { parentId: true } });
      if (parent?.parentId === id) redirect(adminPath(`/categories?error=${encodeURIComponent("ساخت حلقه در درخت دسته‌بندی مجاز نیست.")}`));
      cursor = parent?.parentId ?? null;
    }
  }

  try {
    const data = { name, slug, description, imageUrl, parentId, sortOrder, isActive: formData.get("isActive") === "on" };
    if (id) {
      await db.category.update({ where: { id }, data });
    } else {
      await db.category.create({ data });
    }
    await db.auditLog.create({ data: { actorId: admin.id, action: id ? "category.update" : "category.create", entity: "category", entityId: id || slug, meta: { name } } });
  } catch {
    redirect(adminPath(`/categories?error=${encodeURIComponent("ذخیرهٔ دسته‌بندی ممکن نشد. نامک تکراری است؟")}`));
  }
  revalidatePath("/", "layout");
  revalidatePath("/admin/categories");
  redirect(adminPath("/categories?saved=1"));
}

export async function deleteCategoryAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const [count, children] = await Promise.all([
    db.product.count({ where: { categoryId: id } }),
    db.category.count({ where: { parentId: id } }),
  ]);
  if (count > 0 || children > 0) redirect(adminPath(`/categories?error=${encodeURIComponent("این دسته‌بندی محصول یا زیردسته دارد و حذف نمی‌شود. غیرفعالش کنید.")}`));
  await db.category.delete({ where: { id } });
  revalidatePath("/admin/categories");
  redirect(adminPath("/categories?deleted=1"));
}

export async function saveBrandAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim() || (name ? slugify(name) : "");
  if (!name || !slug) redirect(adminPath(`/brands?error=${encodeURIComponent("نام و نامک لازم است.")}`));
  try {
    if (id) {
      await db.brand.update({ where: { id }, data: { name, slug, description: emptyToNull(formData.get("description")), country: emptyToNull(formData.get("country")), isActive: formData.get("isActive") === "on" } });
    } else {
      await db.brand.create({ data: { name, slug, description: emptyToNull(formData.get("description")), country: emptyToNull(formData.get("country")), isActive: formData.get("isActive") === "on" } });
    }
    await db.auditLog.create({ data: { actorId: admin.id, action: id ? "brand.update" : "brand.create", entity: "brand", entityId: id || slug, meta: { name } } });
  } catch {
    redirect(adminPath(`/brands?error=${encodeURIComponent("ذخیرهٔ برند ممکن نشد. نامک تکراری است؟")}`));
  }
  revalidatePath("/", "layout");
  revalidatePath("/admin/brands");
  redirect(adminPath("/brands?saved=1"));
}

export async function deleteBrandAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const count = await db.product.count({ where: { brandId: id } });
  if (count > 0) redirect(adminPath(`/brands?error=${encodeURIComponent("این برند محصول دارد و حذف نمی‌شود. غیرفعالش کنید.")}`));
  await db.brand.delete({ where: { id } });
  revalidatePath("/admin/brands");
  redirect(adminPath("/brands?deleted=1"));
}

export async function saveCollectionAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim() || (title ? slugify(title) : "");
  const kind = String(formData.get("kind") ?? "CONCERN");
  if (!title || !slug) redirect(adminPath(`/collections?error=${encodeURIComponent("عنوان و نامک لازم است.")}`));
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
    redirect(adminPath(`/collections?error=${encodeURIComponent("ذخیرهٔ کالکسیون ممکن نشد. نامک تکراری است؟")}`));
  }
  revalidatePath("/", "layout");
  revalidatePath("/admin/collections");
  redirect(adminPath("/collections?saved=1"));
}

export async function deleteCollectionAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  await db.collection.delete({ where: { id } });
  revalidatePath("/admin/collections");
  redirect(adminPath("/collections?deleted=1"));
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

  const wasPaid = ["PAID", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"].includes(order.status);
  const restoring = ["CANCELLED", "REFUNDED"].includes(next) && wasPaid;

  try {
    await db.$transaction(async (tx) => {
      if (next === "PAID" && !wasPaid) {
        for (const item of order.items) {
          if (!item.variantId) continue;
          const updated = await tx.productVariant.updateMany({
            where: { id: item.variantId, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          });
          if (updated.count === 0) throw new Error(`موجودی «${item.productName}» کافی نیست.`);
          const after = await tx.productVariant.findUnique({ where: { id: item.variantId }, select: { stock: true } });
          await tx.inventoryMovement.create({ data: { variantId: item.variantId, delta: -item.quantity, stockAfter: after?.stock ?? null, reason: "admin.paid", orderId: order.id, actorId: admin.id } });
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
          const restored = await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } });
          await tx.inventoryMovement.create({ data: { variantId: item.variantId, delta: item.quantity, stockAfter: restored.stock, reason: next === "REFUNDED" ? "admin.refund" : "admin.cancel", orderId: order.id, actorId: admin.id } });
        }
        await tx.payment.updateMany({ where: { orderId: order.id }, data: { status: "REFUNDED" } });
        if (order.couponId) {
          const redemption = await tx.couponRedemption.findUnique({ where: { orderId: order.id } });
          if (redemption) {
            await tx.couponRedemption.delete({ where: { id: redemption.id } });
            await tx.coupon.update({ where: { id: order.couponId }, data: { usedCount: { decrement: 1 } } });
          }
        }
        const snapshot = Array.isArray(order.promotionSnapshot) ? order.promotionSnapshot : [];
        for (const applied of snapshot) {
          if (!applied || typeof applied !== "object" || !("id" in applied)) continue;
          const promotionId = String((applied as { id?: unknown }).id ?? "");
          if (!promotionId || promotionId === order.couponId) continue;
          const promotion = await tx.coupon.findUnique({ where: { id: promotionId }, select: { id: true, usedCount: true } });
          if (promotion && promotion.usedCount > 0) {
            await tx.coupon.update({ where: { id: promotionId }, data: { usedCount: { decrement: 1 } } });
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
  if (!user || user.role === "ADMIN") redirect(adminPath(`/customers?error=${encodeURIComponent("این کاربر قابل تغییر نیست.")}`));
  await db.user.update({ where: { id }, data: { isActive: !user.isActive } });
  await db.session.deleteMany({ where: { userId: id } });
  await db.auditLog.create({ data: { actorId: admin.id, action: "customer.status", entity: "user", entityId: id, meta: { active: !user.isActive } } });
  revalidatePath("/admin/customers");
  redirect(adminPath("/customers?saved=1"));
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

  if (!/^[A-Z0-9_-]{3,40}$/.test(code)) redirect(adminPath(`/coupons?error=${encodeURIComponent("کد باید ۳ تا ۴۰ کاراکتر لاتین باشد.")}`));
  if (type === "PERCENT" && (value < 1 || value > 100)) redirect(adminPath(`/coupons?error=${encodeURIComponent("درصد تخفیف باید بین ۱ تا ۱۰۰ باشد.")}`));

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
    redirect(adminPath(`/coupons?error=${encodeURIComponent("ذخیرهٔ کد ممکن نشد. کد تکراری است؟")}`));
  }
  revalidatePath("/admin/coupons");
  redirect(adminPath("/coupons?saved=1"));
}

export async function toggleCouponAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const coupon = await db.coupon.findUnique({ where: { id } });
  if (!coupon) redirect(adminPath(`/coupons?error=${encodeURIComponent("کد پیدا نشد.")}`));
  await db.coupon.update({ where: { id }, data: { isActive: !coupon.isActive } });
  revalidatePath("/admin/coupons");
  redirect(adminPath("/coupons?saved=1"));
}

/* Reviews */

export async function moderateReviewAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const action = String(formData.get("action") ?? "approve");
  const review = await db.review.findUnique({ where: { id } });
  if (!review) redirect(adminPath(`/reviews?error=${encodeURIComponent("دیدگاه پیدا نشد.")}`));

  if (action === "delete") {
    await db.review.delete({ where: { id } });
  } else {
    await db.review.update({ where: { id }, data: { isApproved: action === "approve" } });
  }
  await recomputeProductRating(review.productId);
  await db.auditLog.create({ data: { actorId: admin.id, action: `review.${action}`, entity: "review", entityId: id } });
  revalidatePath("/admin/reviews");
  revalidatePath("/", "layout");
  redirect(adminPath("/reviews?saved=1"));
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
  if (!data.title || !data.imageUrl) redirect(adminPath(`/content?error=${encodeURIComponent("عنوان و تصویر بنر لازم است.")}`));
  if (id) await db.banner.update({ where: { id }, data });
  else await db.banner.create({ data });
  await db.auditLog.create({ data: { actorId: admin.id, action: id ? "banner.update" : "banner.create", entity: "banner", entityId: id || data.title } });
  revalidatePath("/", "layout");
  revalidatePath("/admin/content");
  redirect(adminPath("/content?saved=1"));
}

export async function deleteBannerAction(formData: FormData) {
  await requireAdmin();
  await db.banner.delete({ where: { id: String(formData.get("id") ?? "") } });
  revalidatePath("/", "layout");
  revalidatePath("/admin/content");
  redirect(adminPath("/content?saved=1"));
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
    author: String(formData.get("author") ?? "تیم AZIN").trim() || "تیم AZIN",
    isPublished,
    publishedAt: isPublished ? new Date() : null,
  };
  if (!title || !slug || !data.excerpt || !data.body) redirect(adminPath(`/content?error=${encodeURIComponent("عنوان، نامک، خلاصه و متن مقاله لازم است.")}`));
  if (id) await db.article.update({ where: { id }, data });
  else await db.article.create({ data });
  await db.auditLog.create({ data: { actorId: admin.id, action: id ? "article.update" : "article.create", entity: "article", entityId: id || slug } });
  revalidatePath("/journal");
  revalidatePath("/admin/content");
  redirect(adminPath("/content?saved=1"));
}

export async function deleteArticleAction(formData: FormData) {
  await requireAdmin();
  await db.article.delete({ where: { id: String(formData.get("id") ?? "") } });
  revalidatePath("/journal");
  revalidatePath("/admin/content");
  redirect(adminPath("/content?saved=1"));
}

export async function savePageAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  if (!title || !slug || !body) redirect(adminPath(`/content?error=${encodeURIComponent("عنوان، نامک و متن صفحه لازم است.")}`));
  const data = { title, slug, body, isPublished: formData.get("isPublished") === "on" };
  if (id) await db.page.update({ where: { id }, data });
  else await db.page.create({ data });
  await db.auditLog.create({ data: { actorId: admin.id, action: id ? "page.update" : "page.create", entity: "page", entityId: id || slug } });
  revalidatePath("/", "layout");
  revalidatePath("/admin/content");
  redirect(adminPath("/content?saved=1"));
}

export async function deletePageAction(formData: FormData) {
  await requireAdmin();
  await db.page.delete({ where: { id: String(formData.get("id") ?? "") } });
  revalidatePath("/", "layout");
  revalidatePath("/admin/content");
  redirect(adminPath("/content?saved=1"));
}

/* Settings */

const SETTING_KEYS = [
  "store.name", "store.slogan", "store.description", "store.email", "store.phone", "store.address",
  "store.instagram", "store.telegram", "store.hours", "store.announcement",
  "shipping.standard", "shipping.express", "shipping.freeThreshold", "shipping.standardDays", "shipping.expressDays",
  "tax.rate", "currency.code", "currency.label", "currency.symbol", "returns.days",
  "seo.title", "seo.description",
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

/* -------------------------------------------------------------------------- */
/* Promotions, labels, inventory and bulk operations                           */
/* -------------------------------------------------------------------------- */

const promotionSchema = z.object({
  internalName: z.string().trim().min(2, "نام داخلی کمپین لازم است.").max(120),
  title: z.string().trim().min(2, "عنوان مشتری‌پسند لازم است.").max(160),
  description: z.string().trim().max(1000).optional(),
  message: z.string().trim().max(500).optional(),
  bannerImage: z.string().trim().max(500).optional(),
  code: z.string().trim().max(40).optional(),
  type: z.enum(["PERCENT", "FIXED"]),
  scope: z.enum(["ORDER", "PRODUCTS", "CATEGORIES", "SHIPPING"]),
  automatic: z.boolean(),
  priority: z.coerce.number().int().min(0).max(1000).default(0),
  stackable: z.boolean(),
  value: z.coerce.number().int().min(0).max(1_000_000_000),
  minSubtotal: z.coerce.number().int().min(0).max(1_000_000_000).default(0),
  maxDiscount: z.union([z.coerce.number().int().min(0), z.literal(""), z.null()]).optional(),
  maxUses: z.union([z.coerce.number().int().min(1), z.literal(""), z.null()]).optional(),
  perUserLimit: z.union([z.coerce.number().int().min(1), z.literal(""), z.null()]).optional(),
  startsAt: z.string().trim().optional(),
  endsAt: z.string().trim().optional(),
  isActive: z.boolean(),
  targetProductIds: z.array(z.string()).max(500),
  targetCategoryIds: z.array(z.string()).max(100),
  excludedProductIds: z.array(z.string()).max(500),
  excludedCategoryIds: z.array(z.string()).max(100),
});

function parseStringArray(value: FormDataEntryValue | null): string[] {
  try {
    const parsed = JSON.parse(String(value ?? "[]"));
    return z.array(z.string()).max(500).parse(parsed);
  } catch {
    throw new Error("انتخاب محصولات یا دسته‌بندی‌ها معتبر نیست.");
  }
}

function parseDate(value: string, label: string): Date | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error(`${label} معتبر نیست.`);
  return date;
}

async function syncPromotionTargets(
  tx: Prisma.TransactionClient,
  promotionId: string,
  data: {
    targetProductIds: string[];
    targetCategoryIds: string[];
    excludedProductIds: string[];
    excludedCategoryIds: string[];
  },
) {
  await tx.promotionTargetProduct.deleteMany({ where: { promotionId } });
  await tx.promotionTargetCategory.deleteMany({ where: { promotionId } });
  await tx.promotionExcludedProduct.deleteMany({ where: { promotionId } });
  await tx.promotionExcludedCategory.deleteMany({ where: { promotionId } });
  if (data.targetProductIds.length) {
    await tx.promotionTargetProduct.createMany({
      data: data.targetProductIds.map((productId) => ({ promotionId, productId })),
      skipDuplicates: true,
    });
  }
  if (data.targetCategoryIds.length) {
    await tx.promotionTargetCategory.createMany({
      data: data.targetCategoryIds.map((categoryId) => ({ promotionId, categoryId })),
      skipDuplicates: true,
    });
  }
  if (data.excludedProductIds.length) {
    await tx.promotionExcludedProduct.createMany({
      data: data.excludedProductIds.map((productId) => ({ promotionId, productId })),
      skipDuplicates: true,
    });
  }
  if (data.excludedCategoryIds.length) {
    await tx.promotionExcludedCategory.createMany({
      data: data.excludedCategoryIds.map((categoryId) => ({ promotionId, categoryId })),
      skipDuplicates: true,
    });
  }
}

export async function savePromotionAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  let targetProductIds: string[];
  let targetCategoryIds: string[];
  let excludedProductIds: string[];
  let excludedCategoryIds: string[];
  try {
    targetProductIds = parseStringArray(formData.get("targetProductIds"));
    targetCategoryIds = parseStringArray(formData.get("targetCategoryIds"));
    excludedProductIds = parseStringArray(formData.get("excludedProductIds"));
    excludedCategoryIds = parseStringArray(formData.get("excludedCategoryIds"));
  } catch (error) {
    return { error: error instanceof Error ? error.message : "انتخاب‌های کمپین معتبر نیست." };
  }

  const parsed = promotionSchema.safeParse({
    internalName: formData.get("internalName"),
    title: formData.get("title"),
    description: formData.get("description"),
    message: formData.get("message"),
    bannerImage: formData.get("bannerImage"),
    code: String(formData.get("code") ?? ""),
    type: formData.get("type"),
    scope: formData.get("scope"),
    automatic: formData.get("automatic") === "on",
    priority: formData.get("priority") || 0,
    stackable: formData.get("stackable") === "on",
    value: formData.get("value"),
    minSubtotal: formData.get("minSubtotal") || 0,
    maxDiscount: formData.get("maxDiscount"),
    maxUses: formData.get("maxUses"),
    perUserLimit: formData.get("perUserLimit"),
    startsAt: formData.get("startsAt"),
    endsAt: formData.get("endsAt"),
    isActive: formData.get("isActive") === "on",
    targetProductIds,
    targetCategoryIds,
    excludedProductIds,
    excludedCategoryIds,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "اطلاعات کمپین معتبر نیست." };

  const data = parsed.data;
  if (data.type === "PERCENT" && (data.value < 1 || data.value > 100)) {
    return { error: "درصد تخفیف باید بین ۱ تا ۱۰۰ باشد." };
  }
  if (!data.automatic && !data.code) return { error: "برای کمپین کددار، کد تخفیف لازم است." };
  if (data.automatic && data.code) return { error: "کمپین خودکار نباید کد تخفیف داشته باشد." };
  if (data.code && !/^[A-Za-z0-9_-]{3,40}$/.test(data.code)) return { error: "کد تخفیف باید ۳ تا ۴۰ کاراکتر لاتین باشد." };
  if ((data.scope === "PRODUCTS" || data.scope === "CATEGORIES") && !targetProductIds.length && !targetCategoryIds.length) {
    return { error: "برای کمپین محصولی، حداقل یک محصول یا دسته‌بندی انتخاب کنید." };
  }

  let startsAt: Date | null;
  let endsAt: Date | null;
  try {
    startsAt = parseDate(data.startsAt ?? "", "تاریخ شروع");
    endsAt = parseDate(data.endsAt ?? "", "تاریخ پایان");
  } catch (error) {
    return { error: error instanceof Error ? error.message : "تاریخ کمپین معتبر نیست." };
  }
  if (startsAt && endsAt && startsAt >= endsAt) return { error: "تاریخ شروع باید قبل از تاریخ پایان باشد." };

  try {
    let promotionId = id;
    await db.$transaction(async (tx) => {
      const payload = {
        code: data.automatic ? null : data.code?.toUpperCase() ?? null,
        internalName: data.internalName,
        title: data.title,
        description: emptyToNull(data.description),
        message: emptyToNull(data.message),
        bannerImage: emptyToNull(data.bannerImage),
        type: data.type,
        scope: data.scope,
        automatic: data.automatic,
        priority: data.priority,
        stackable: data.stackable,
        value: data.value,
        minSubtotal: data.minSubtotal,
        maxDiscount: data.maxDiscount === "" || data.maxDiscount === null || data.maxDiscount === undefined ? null : Number(data.maxDiscount),
        maxUses: data.maxUses === "" || data.maxUses === null || data.maxUses === undefined ? null : Number(data.maxUses),
        perUserLimit: data.perUserLimit === "" || data.perUserLimit === null || data.perUserLimit === undefined ? null : Number(data.perUserLimit),
        startsAt,
        endsAt,
        isActive: data.isActive,
      };
      if (id) {
        await tx.coupon.update({ where: { id }, data: payload });
      } else {
        const created = await tx.coupon.create({ data: payload });
        promotionId = created.id;
      }
      await syncPromotionTargets(tx, promotionId, { targetProductIds, targetCategoryIds, excludedProductIds, excludedCategoryIds });
      await tx.auditLog.create({
        data: { actorId: admin.id, action: id ? "promotion.update" : "promotion.create", entity: "promotion", entityId: promotionId, meta: { title: data.title } },
      });
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "ذخیرهٔ کمپین ممکن نشد. کد تکراری است؟" };
  }

  revalidatePath("/", "layout");
  revalidatePath("/admin/promotions");
  revalidatePath("/admin/coupons");
  redirect(adminPath("/promotions?saved=1"));
}

export async function togglePromotionAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const promotion = await db.coupon.findUnique({ where: { id } });
  if (!promotion) redirect(adminPath(`/promotions?error=${encodeURIComponent("کمپین پیدا نشد.")}`));
  await db.coupon.update({ where: { id }, data: { isActive: !promotion.isActive } });
  revalidatePath("/", "layout");
  revalidatePath("/admin/promotions");
  redirect(adminPath("/promotions?saved=1"));
}

export async function deletePromotionAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const promotion = await db.coupon.findUnique({ where: { id }, select: { usedCount: true } });
  if (!promotion) redirect(adminPath(`/promotions?error=${encodeURIComponent("کمپین پیدا نشد.")}`));
  if (promotion.usedCount > 0) {
    await db.coupon.update({ where: { id }, data: { isActive: false } });
  } else {
    await db.coupon.delete({ where: { id } });
  }
  revalidatePath("/", "layout");
  revalidatePath("/admin/promotions");
  redirect(adminPath("/promotions?saved=1"));
}

export async function saveLabelAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim() || (name ? slugify(name) : "");
  const color = String(formData.get("color") ?? "#80664F").trim();
  const textColor = String(formData.get("textColor") ?? "#F4EDE3").trim();
  const sortOrder = Number(toLatinDigits(String(formData.get("sortOrder") ?? "0"))) || 0;
  if (!name || !slug) redirect(adminPath(`/labels?error=${encodeURIComponent("نام و نامک برچسب لازم است.")}`));
  if (!/^#[0-9a-fA-F]{6}$/.test(color) || !/^#[0-9a-fA-F]{6}$/.test(textColor)) {
    redirect(adminPath(`/labels?error=${encodeURIComponent("رنگ باید کد HEX شش‌رقمی باشد.")}`));
  }
  try {
    const data = { name, slug, color, textColor, sortOrder, isActive: formData.get("isActive") === "on" };
    if (id) await db.productLabel.update({ where: { id }, data });
    else await db.productLabel.create({ data });
    await db.auditLog.create({ data: { actorId: admin.id, action: id ? "label.update" : "label.create", entity: "productLabel", entityId: id || slug, meta: { name } } });
  } catch {
    redirect(adminPath(`/labels?error=${encodeURIComponent("ذخیرهٔ برچسب ممکن نشد. نامک تکراری است؟")}`));
  }
  revalidatePath("/", "layout");
  revalidatePath("/admin/labels");
  redirect(adminPath("/labels?saved=1"));
}

export async function deleteLabelAction(formData: FormData) {
  await requireAdmin();
  await db.productLabel.delete({ where: { id: String(formData.get("id") ?? "") } });
  revalidatePath("/", "layout");
  revalidatePath("/admin/labels");
  redirect(adminPath("/labels?saved=1"));
}

export async function adjustInventoryAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const variantId = String(formData.get("variantId") ?? "");
  const mode = String(formData.get("mode") ?? "add");
  const quantity = Math.floor(Number(toLatinDigits(String(formData.get("quantity") ?? "0"))));
  const reason = String(formData.get("reason") ?? "admin.adjust").trim().slice(0, 80) || "admin.adjust";
  const note = emptyToNull(formData.get("note"));
  if (!variantId || !Number.isFinite(quantity) || quantity < 0) return { error: "تعداد موجودی معتبر نیست." };

  try {
    await db.$transaction(async (tx) => {
      const variant = await tx.productVariant.findUnique({ where: { id: variantId }, select: { stock: true, productId: true } });
      if (!variant) throw new Error("تنوع محصول پیدا نشد.");
      let nextStock: number;
      if (mode === "set") nextStock = quantity;
      else if (mode === "remove") nextStock = variant.stock - quantity;
      else nextStock = variant.stock + quantity;
      if (nextStock < 0) throw new Error("موجودی نمی‌تواند منفی شود.");
      const delta = nextStock - variant.stock;
      await tx.productVariant.update({ where: { id: variantId }, data: { stock: nextStock } });
      await tx.inventoryMovement.create({
        data: { variantId, delta, stockAfter: nextStock, reason, note, actorId: admin.id },
      });
      await tx.auditLog.create({
        data: { actorId: admin.id, action: "inventory.adjust", entity: "variant", entityId: variantId, meta: { from: variant.stock, to: nextStock, reason, note } },
      });
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "تغییر موجودی ممکن نشد." };
  }
  revalidatePath("/admin/inventory");
  revalidatePath("/admin/products");
  revalidatePath("/", "layout");
  return { ok: true, success: "موجودی به‌روزرسانی شد." };
}

export async function bulkProductAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  let ids: string[];
  try {
    ids = z.array(z.string()).min(1, "حداقل یک محصول انتخاب کنید.").max(500).parse(JSON.parse(String(formData.get("ids") ?? "[]")));
  } catch (error) {
    return { error: error instanceof Error ? error.message : "انتخاب محصولات معتبر نیست." };
  }
  const action = String(formData.get("action") ?? "");
  const value = String(formData.get("value") ?? "");

  try {
    await db.$transaction(async (tx) => {
      if (action === "activate" || action === "archive" || action === "draft") {
        const status = action === "activate" ? "ACTIVE" : action === "archive" ? "ARCHIVED" : "DRAFT";
        await tx.product.updateMany({ where: { id: { in: ids } }, data: { status, isActive: status === "ACTIVE" } });
      } else if (action === "category") {
        if (!value) throw new Error("دسته‌بندی مقصد را انتخاب کنید.");
        await tx.product.updateMany({ where: { id: { in: ids } }, data: { categoryId: value } });
      } else if (action === "label") {
        if (!value) throw new Error("برچسب را انتخاب کنید.");
        await tx.productLabelAssignment.createMany({
          data: ids.map((productId) => ({ productId, labelId: value })),
          skipDuplicates: true,
        });
      } else if (action === "stock") {
        const amount = Math.floor(Number(toLatinDigits(value)));
        if (!Number.isFinite(amount) || amount < 0) throw new Error("تعداد موجودی معتبر نیست.");
        const mode = String(formData.get("stockMode") ?? "add");
        const variants = await tx.productVariant.findMany({ where: { productId: { in: ids } } });
        for (const variant of variants) {
          const nextStock = mode === "set" ? amount : variant.stock + amount;
          if (nextStock < 0) continue;
          await tx.productVariant.update({ where: { id: variant.id }, data: { stock: nextStock } });
          await tx.inventoryMovement.create({
            data: { variantId: variant.id, delta: nextStock - variant.stock, stockAfter: nextStock, reason: "admin.bulk", actorId: admin.id },
          });
        }
      } else if (action === "discount") {
        const percent = Math.floor(Number(toLatinDigits(value)));
        if (!Number.isFinite(percent) || percent < 1 || percent > 100) throw new Error("درصد تخفیف باید بین ۱ تا ۱۰۰ باشد.");
        const promotion = await tx.coupon.create({
          data: {
            internalName: `تخفیف گروهی ${new Date().toLocaleDateString("fa-IR")}`,
            title: "تخفیف گروهی",
            type: "PERCENT",
            scope: "PRODUCTS",
            automatic: true,
            stackable: true,
            priority: 1,
            value: percent,
            isActive: true,
            startsAt: new Date(),
          },
        });
        await tx.promotionTargetProduct.createMany({
          data: ids.map((productId) => ({ promotionId: promotion.id, productId })),
          skipDuplicates: true,
        });
      } else {
        throw new Error("عملیات گروهی پشتیبانی نمی‌شود.");
      }
      await tx.auditLog.create({
        data: { actorId: admin.id, action: `product.bulk.${action}`, entity: "product", entityId: ids.join(","), meta: { count: ids.length, value } },
      });
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "عملیات گروهی ممکن نشد." };
  }

  revalidatePath("/", "layout");
  revalidatePath("/admin/products");
  revalidatePath("/admin/inventory");
  return { ok: true, success: "عملیات گروهی انجام شد." };
}
