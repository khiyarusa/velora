"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { clearCart, getCartView } from "@/lib/cart";
import { COUPON_COOKIE } from "@/lib/constants";
import { checkoutSchema, firstError } from "@/lib/validation";
import { getSettings } from "@/lib/settings";
import { shippingCost } from "@/lib/orders";
import { getPaymentProvider } from "@/lib/payments";
import { getShippingMethods } from "@/lib/shipping";
import { toLatinDigits } from "@/lib/text";
import {
  bestOrderPromotion,
  evaluateCoupon,
  getCouponByCode,
  getPromotionUsageCount,
  getStorePromotions,
  priceVariant,
  type AppliedPromotion,
  type PromotionLine,
} from "@/lib/promotions";

export type CheckoutState = { error?: string; success?: string } | null;

function persianYear(): string {
  return toLatinDigits(new Intl.DateTimeFormat("fa-IR", { year: "numeric" }).format(new Date()));
}

async function makeOrderNumber(): Promise<string> {
  const year = persianYear();
  const count = await db.order.count();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const suffix = String(1001 + count + attempt).padStart(4, "0");
    const number = `AZ-${year}-${suffix}`;
    const exists = await db.order.findUnique({ where: { number }, select: { id: true } });
    if (!exists) return number;
  }
  return `AZ-${year}-${Date.now().toString().slice(-6)}`;
}

export async function placeOrderAction(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const parsed = checkoutSchema.safeParse({
    email: formData.get("email"),
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
    province: formData.get("province"),
    city: formData.get("city"),
    postalCode: formData.get("postalCode"),
    line1: formData.get("line1"),
    line2: formData.get("line2") || "",
    note: formData.get("note") || "",
    shippingMethod: formData.get("shippingMethod"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const [cart, user, settings, jar, promotions] = await Promise.all([
    getCartView(),
    getSessionUser(),
    getSettings(),
    cookies(),
    getStorePromotions(),
  ]);
  if (!cart.cartId || cart.items.length === 0) return { error: "سبد خرید شما خالی است." };
  if (cart.hasIssues) return { error: "یکی از محصولات سبد خرید ناموجود یا کم‌موجود است. سبد را به‌روزرسانی کنید." };

  const variantIds = cart.items.map((item) => item.variantId);
  const variants = await db.productVariant.findMany({
    where: { id: { in: variantIds } },
    include: { product: { select: { id: true, name: true, slug: true, status: true, isActive: true, categoryId: true, compareAtPrice: true, category: { select: { parentId: true } } } } },
  });
  const variantMap = new Map(variants.map((variant) => [variant.id, variant]));

  const lines = [];
  for (const item of cart.items) {
    const variant = variantMap.get(item.variantId);
    if (!variant || !variant.isActive || !variant.product.isActive || variant.product.status !== "ACTIVE") {
      return { error: `محصول «${item.name}» دیگر در دسترس نیست.` };
    }
    if (variant.stock < item.quantity) {
      return { error: `موجودی «${item.name}» کافی نیست. سبد خرید را به‌روزرسانی کنید.` };
    }
    const pricing = priceVariant({ ...variant.product, categoryParentId: variant.product.category.parentId }, variant, promotions);
    lines.push({
      productId: item.productId,
      variantId: item.variantId,
      categoryId: variant.product.categoryId,
      productName: item.name,
      variantName: variant.name,
      sku: variant.sku,
      imageUrl: item.image,
      originalUnitPrice: pricing.originalPrice,
      unitPrice: pricing.price,
      productDiscount: (pricing.originalPrice - pricing.price) * item.quantity,
      promotionName: pricing.promotion?.title ?? null,
      promotionId: pricing.promotion?.id ?? null,
      quantity: item.quantity,
      lineTotal: pricing.price * item.quantity,
    });
  }

  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const productDiscount = lines.reduce((sum, line) => sum + line.productDiscount, 0);
  const methods = await getShippingMethods();
  const config = {
    standardShipping: methods.standard.price,
    expressShipping: methods.express.price,
    freeShippingThreshold: Number(settings["shipping.freeThreshold"]) || 1_500_000,
    taxRate: Number(settings["tax.rate"]) || 0,
  };
  const baseShipping = shippingCost(subtotal, parsed.data.shippingMethod, config);

  const promoLines: PromotionLine[] = lines.map((line) => ({
    productId: line.productId,
    categoryId: line.categoryId,
    unitPrice: line.unitPrice,
    originalUnitPrice: line.originalUnitPrice,
    quantity: line.quantity,
    lineTotal: line.lineTotal,
    promotionId: line.promotionId,
    promotionTitle: line.promotionName,
  }));

  const code = jar.get(COUPON_COOKIE)?.value ?? null;
  const coupon = await getCouponByCode(code);
  let couponEval = evaluateCoupon(coupon, promoLines, subtotal, baseShipping);
  if (couponEval.valid && coupon && user && coupon.perUserLimit) {
    const used = await getPromotionUsageCount(coupon.id, user.id);
    if (used >= coupon.perUserLimit) {
      couponEval = { ...couponEval, valid: false, amount: 0, message: "شما قبلاً از این کد در سقف مجاز استفاده کرده‌اید." };
    }
  }

  const automaticOrder = bestOrderPromotion(promotions, promoLines, subtotal, baseShipping);
  if (couponEval.valid && automaticOrder && !couponEval.promotion?.stackable) {
    couponEval = { ...couponEval, valid: false, amount: 0, message: "این کد با کمپین خودکار فروشگاه قابل ترکیب نیست." };
  }
  const canStackAutomatic = automaticOrder && (!couponEval.valid || Boolean(couponEval.promotion?.stackable));
  const automaticAmount = canStackAutomatic ? automaticOrder?.amount ?? 0 : 0;
  const automaticScope = canStackAutomatic ? automaticOrder?.promotion.scope : null;
  const couponAmount = couponEval.valid ? couponEval.amount : 0;
  const couponScope = couponEval.valid ? couponEval.promotion?.scope : null;

  const shippingDiscount = (automaticScope === "SHIPPING" ? automaticAmount : 0)
    + (couponScope === "SHIPPING" ? couponAmount : 0);
  const discount = (automaticScope === "ORDER" ? automaticAmount : 0)
    + (couponScope && couponScope !== "SHIPPING" ? couponAmount : 0);
  const shipping = Math.max(0, baseShipping - shippingDiscount);
  const tax = Math.round(((subtotal - discount) * config.taxRate) / 100);
  const total = Math.max(0, subtotal - discount + shipping + tax);

  const appliedPromotions: AppliedPromotion[] = [];
  for (const line of lines) {
    if (line.promotionName && line.promotionId) {
      if (!appliedPromotions.some((promotion) => promotion.id === line.promotionId)) {
        appliedPromotions.push({ id: line.promotionId, title: line.promotionName, amount: 0, scope: "PRODUCTS" });
      }
    }
  }
  if (automaticAmount > 0 && automaticOrder) {
    appliedPromotions.push({
      id: automaticOrder.promotion.id,
      title: automaticOrder.promotion.title ?? automaticOrder.promotion.internalName ?? "کمپین فروشگاه",
      amount: automaticAmount,
      scope: automaticOrder.promotion.scope,
    });
  }
  if (couponEval.valid && couponEval.promotion) {
    appliedPromotions.push({
      id: couponEval.promotion.id,
      title: couponEval.promotion.title ?? couponEval.promotion.internalName ?? couponEval.promotion.code ?? "کد تخفیف",
      amount: couponAmount,
      scope: couponEval.promotion.scope,
    });
  }

  if (user && appliedPromotions.length > 0) {
    const customerOrders = await db.order.findMany({
      where: { userId: user.id, status: { in: ["PAID", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] } },
      select: { promotionSnapshot: true },
    });
    for (const applied of appliedPromotions) {
      if (applied.id.startsWith("product:")) continue;
      const promotion = await db.coupon.findUnique({ where: { id: applied.id }, select: { perUserLimit: true, title: true, internalName: true } });
      if (!promotion?.perUserLimit) continue;
      const usedByCustomer = customerOrders.filter((order) => {
        const snapshot = Array.isArray(order.promotionSnapshot) ? order.promotionSnapshot : [];
        return snapshot.some((item) => item && typeof item === "object" && "id" in item && (item as { id?: unknown }).id === applied.id);
      }).length;
      if (usedByCustomer >= promotion.perUserLimit) {
        return { error: `سقف استفادهٔ شما از کمپین «${promotion.title ?? promotion.internalName ?? applied.title}» تکمیل شده است.` };
      }
    }
  }

  const provider = getPaymentProvider();
  const number = await makeOrderNumber();
  const intent = await provider.createIntent({ orderNumber: number, amount: total });

  const order = await db.order.create({
    data: {
      number,
      userId: user?.id ?? null,
      email: parsed.data.email,
      status: "AWAITING_PAYMENT",
      subtotal,
      productDiscount,
      discount,
      shipping,
      tax,
      total,
      couponId: couponEval.valid ? coupon?.id : null,
      promotionSnapshot: appliedPromotions,
      shippingMethod: parsed.data.shippingMethod,
      shippingName: parsed.data.fullName,
      shippingPhone: parsed.data.phone,
      shippingProvince: parsed.data.province,
      shippingCity: parsed.data.city,
      shippingPostal: parsed.data.postalCode,
      shippingLine: [parsed.data.line1, parsed.data.line2].filter(Boolean).join("، "),
      note: parsed.data.note || null,
      items: {
        create: lines.map((line) => ({
          productId: line.productId,
          variantId: line.variantId,
          productName: line.productName,
          variantName: line.variantName,
          sku: line.sku,
          imageUrl: line.imageUrl,
          originalUnitPrice: line.originalUnitPrice,
          promotionName: line.promotionName,
          productDiscount: line.productDiscount,
          unitPrice: line.unitPrice,
          quantity: line.quantity,
          lineTotal: line.lineTotal,
        })),
      },
      payments: {
        create: {
          provider: intent.provider,
          status: "PENDING",
          amount: total,
          reference: intent.reference,
          simulated: true,
        },
      },
      events: { create: { status: "AWAITING_PAYMENT", note: "سفارش ثبت شد و در انتظار پرداخت شبیه‌سازی‌شده است." } },
    },
  });

  revalidatePath("/admin/orders");
  redirect(`/checkout/pay/${order.publicToken}`);
}

export async function payOrderAction(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const token = String(formData.get("token") ?? "");
  if (!token) return { error: "شناسهٔ سفارش معتبر نیست." };

  const order = await db.order.findUnique({
    where: { publicToken: token },
    include: { items: true, payments: { orderBy: { createdAt: "desc" } } },
  });
  if (!order) return { error: "سفارش پیدا نشد." };
  if (["PAID", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"].includes(order.status)) {
    redirect(`/order/${order.publicToken}`);
  }
  if (order.status !== "AWAITING_PAYMENT" && order.status !== "PENDING") {
    return { error: "این سفارش در وضعیت قابل پرداخت نیست." };
  }

  const provider = getPaymentProvider();
  const intent = await provider.confirm({
    reference: order.payments[0]?.reference ?? `SIM-${order.number}`,
    amount: order.total,
  });
  if (intent.status !== "PAID") return { error: "پرداخت شبیه‌سازی‌شده تأیید نشد. دوباره تلاش کنید." };

  try {
    await db.$transaction(async (tx) => {
      for (const item of order.items) {
        if (!item.variantId) continue;
        const updated = await tx.productVariant.updateMany({
          where: { id: item.variantId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (updated.count === 0) throw new Error(`موجودی «${item.productName}» تأمین نیست.`);
        const after = await tx.productVariant.findUnique({ where: { id: item.variantId }, select: { stock: true } });
        await tx.inventoryMovement.create({
          data: {
            variantId: item.variantId,
            delta: -item.quantity,
            stockAfter: after?.stock ?? null,
            reason: "order.paid",
            orderId: order.id,
          },
        });
      }

      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "PAID",
          paidAt: new Date(),
          payments: { updateMany: { where: { orderId: order.id }, data: { status: "PAID", paidAt: new Date() } } },
        },
      });
      await tx.orderEvent.create({
        data: { orderId: order.id, status: "PAID", note: "پرداخت شبیه‌سازی‌شده با موفقیت ثبت شد." },
      });

      if (order.couponId) {
        await tx.coupon.update({ where: { id: order.couponId }, data: { usedCount: { increment: 1 } } });
        await tx.couponRedemption.create({
          data: { couponId: order.couponId, orderId: order.id, userId: order.userId },
        }).catch(() => undefined);
      }

      const snapshot = Array.isArray(order.promotionSnapshot) ? order.promotionSnapshot : [];
      for (const applied of snapshot) {
        if (!applied || typeof applied !== "object" || !("id" in applied)) continue;
        const promotionId = String((applied as { id?: unknown }).id ?? "");
        if (!promotionId || promotionId === order.couponId) continue;
        const promotion = await tx.coupon.findUnique({ where: { id: promotionId }, select: { id: true } });
        if (promotion) {
          await tx.coupon.update({ where: { id: promotionId }, data: { usedCount: { increment: 1 } } });
        }
      }
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "ثبت پرداخت ممکن نشد." };
  }

  await clearCart();
  revalidatePath("/account/orders");
  revalidatePath("/admin/orders");
  redirect(`/order/${order.publicToken}`);
}
