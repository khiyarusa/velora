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
import { calculateTotals, validateCoupon } from "@/lib/orders";
import { getPaymentProvider } from "@/lib/payments";
import { getShippingMethods } from "@/lib/shipping";
import { toLatinDigits } from "@/lib/text";

export type CheckoutState = { error?: string; success?: string } | null;

function persianYear(): string {
  return toLatinDigits(new Intl.DateTimeFormat("fa-IR", { year: "numeric" }).format(new Date()));
}

async function makeOrderNumber(): Promise<string> {
  const year = persianYear();
  const count = await db.order.count();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const suffix = String(1001 + count + attempt).padStart(4, "0");
    const number = `VL-${year}-${suffix}`;
    const exists = await db.order.findUnique({ where: { number }, select: { id: true } });
    if (!exists) return number;
  }
  return `VL-${year}-${Date.now().toString().slice(-6)}`;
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

  const [cart, user, settings, jar] = await Promise.all([getCartView(), getSessionUser(), getSettings(), cookies()]);
  if (!cart.cartId || cart.items.length === 0) return { error: "سبد خرید شما خالی است." };
  if (cart.hasIssues) return { error: "یکی از محصولات سبد خرید ناموجود یا کم‌موجود است. سبد را به‌روزرسانی کنید." };

  // Re-read every price and stock value from the database. Client totals are ignored.
  const variantIds = cart.items.map((item) => item.variantId);
  const variants = await db.productVariant.findMany({
    where: { id: { in: variantIds } },
    include: { product: { select: { name: true, slug: true, isActive: true } } },
  });
  const variantMap = new Map(variants.map((variant) => [variant.id, variant]));

  const lines = [];
  for (const item of cart.items) {
    const variant = variantMap.get(item.variantId);
    if (!variant || !variant.isActive || !variant.product.isActive) {
      return { error: `محصول «${item.name}» دیگر در دسترس نیست.` };
    }
    if (variant.stock < item.quantity) {
      return { error: `موجودی «${item.name}» کافی نیست. سبد خرید را به‌روزرسانی کنید.` };
    }
    lines.push({
      productId: item.productId,
      variantId: item.variantId,
      productName: item.name,
      variantName: variant.name,
      sku: variant.sku,
      imageUrl: item.image,
      unitPrice: variant.price,
      quantity: item.quantity,
      lineTotal: variant.price * item.quantity,
    });
  }

  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const code = jar.get(COUPON_COOKIE)?.value ?? null;
  const coupon = code ? await db.coupon.findUnique({ where: { code } }) : null;
  const couponCheck = validateCoupon(coupon, subtotal);
  if (coupon && couponCheck.valid && user && coupon.perUserLimit) {
    const usedByCustomer = await db.couponRedemption.count({
      where: { couponId: coupon.id, userId: user.id },
    });
    if (usedByCustomer >= coupon.perUserLimit) {
      return { error: "شما قبلاً از این کد تخفیف در سقف مجاز استفاده کرده‌اید." };
    }
  }

  const methods = await getShippingMethods();
  const config = {
    standardShipping: methods.standard.price,
    expressShipping: methods.express.price,
    freeShippingThreshold: Number(settings["shipping.freeThreshold"]) || 1_500_000,
    taxRate: Number(settings["tax.rate"]) || 0,
  };
  const totals = calculateTotals(subtotal, couponCheck.valid ? coupon : null, parsed.data.shippingMethod, config);
  const provider = getPaymentProvider();
  const number = await makeOrderNumber();
  const intent = await provider.createIntent({ orderNumber: number, amount: totals.total });

  const order = await db.order.create({
    data: {
      number,
      userId: user?.id ?? null,
      email: parsed.data.email,
      status: "AWAITING_PAYMENT",
      subtotal: totals.subtotal,
      discount: totals.discount,
      shipping: totals.shipping,
      tax: totals.tax,
      total: totals.total,
      couponId: totals.couponCode ? coupon?.id : null,
      shippingMethod: parsed.data.shippingMethod,
      shippingName: parsed.data.fullName,
      shippingPhone: parsed.data.phone,
      shippingProvince: parsed.data.province,
      shippingCity: parsed.data.city,
      shippingPostal: parsed.data.postalCode,
      shippingLine: [parsed.data.line1, parsed.data.line2].filter(Boolean).join("، "),
      note: parsed.data.note || null,
      items: { create: lines },
      payments: {
        create: {
          provider: intent.provider,
          status: "PENDING",
          amount: totals.total,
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
  if (order.status === "PAID" || order.status === "PROCESSING" || order.status === "SHIPPED" || order.status === "DELIVERED") {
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
        if (updated.count === 0) {
          throw new Error(`موجودی «${item.productName}» تأمین نیست.`);
        }
        await tx.inventoryMovement.create({
          data: {
            variantId: item.variantId,
            delta: -item.quantity,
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
          payments: {
            updateMany: {
              where: { orderId: order.id },
              data: { status: "PAID", paidAt: new Date() },
            },
          },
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
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "ثبت پرداخت ممکن نشد." };
  }

  await clearCart();
  revalidatePath("/account/orders");
  revalidatePath("/admin/orders");
  redirect(`/order/${order.publicToken}`);
}
