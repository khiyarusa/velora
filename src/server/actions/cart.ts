"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCartView, getOrCreateCart } from "@/lib/cart";
import { COUPON_COOKIE } from "@/lib/constants";
import { couponCodeSchema, firstError } from "@/lib/validation";
import { evaluateCoupon, getCouponByCode, getPromotionUsageCount } from "@/lib/promotions";
import { getSessionUser } from "@/lib/auth";

export type CartActionState = { ok: boolean; error?: string; message?: string; count?: number } | null;

export async function addToCartAction(input: {
  productId: string;
  variantId: string;
  quantity?: number;
}): Promise<CartActionState> {
  const quantity = Math.max(1, Math.min(10, Number(input.quantity) || 1));

  const variant = await db.productVariant.findUnique({
    where: { id: input.variantId },
    include: { product: { select: { id: true, isActive: true, slug: true } } },
  });

  if (!variant || variant.productId !== input.productId || !variant.isActive || !variant.product.isActive) {
    return { ok: false, error: "این محصول در دسترس نیست." };
  }
  if (variant.stock < 1) return { ok: false, error: "این محصول فعلاً ناموجود است." };

  const cart = await getOrCreateCart();
  const existing = cart.items.find((item) => item.variantId === variant.id);
  const nextQuantity = Math.min(variant.stock, 10, (existing?.quantity ?? 0) + quantity);

  if (existing) {
    await db.cartItem.update({ where: { id: existing.id }, data: { quantity: nextQuantity } });
  } else {
    await db.cartItem.create({
      data: { cartId: cart.id, productId: variant.productId, variantId: variant.id, quantity: nextQuantity },
    });
  }

  const view = await getCartView();
  revalidatePath("/", "layout");
  revalidatePath(`/product/${variant.product.slug}`);

  return {
    ok: true,
    message: nextQuantity >= variant.stock ? "بیشتر از موجودی انبار نمی‌توانید اضافه کنید." : "به سبد خرید اضافه شد.",
    count: view.count,
  };
}

export async function updateCartItemAction(itemId: string, quantity: number): Promise<CartActionState> {
  const cart = await getOrCreateCart();
  const item = cart.items.find((row) => row.id === itemId);
  if (!item) return { ok: false, error: "این ردیف در سبد شما نیست." };

  if (quantity <= 0) {
    await db.cartItem.delete({ where: { id: item.id } });
    revalidatePath("/cart");
    revalidatePath("/", "layout");
    return { ok: true, message: "از سبد حذف شد." };
  }

  if (quantity > item.variant.stock) {
    return { ok: false, error: `فقط ${item.variant.stock} عدد از این محصول موجود است.` };
  }

  await db.cartItem.update({
    where: { id: item.id },
    data: { quantity: Math.min(10, Math.max(1, Math.floor(quantity))) },
  });
  revalidatePath("/cart");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removeCartItemAction(itemId: string): Promise<CartActionState> {
  const cart = await getOrCreateCart();
  const item = cart.items.find((row) => row.id === itemId);
  if (!item) return { ok: false, error: "این ردیف در سبد شما نیست." };
  await db.cartItem.delete({ where: { id: item.id } });
  revalidatePath("/cart");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function applyCouponAction(_prev: CartActionState, formData: FormData): Promise<CartActionState> {
  const parsed = couponCodeSchema.safeParse(formData.get("code"));
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };

  const coupon = await getCouponByCode(parsed.data);
  if (!coupon) return { ok: false, error: "این کد تخفیف وجود ندارد." };

  const [view, user] = await Promise.all([getCartView(), getSessionUser()]);
  const lines = view.items.filter((item) => item.available).map((item) => ({
    productId: item.productId,
    categoryId: item.categoryId,
    unitPrice: item.unitPrice,
    originalUnitPrice: item.originalUnitPrice,
    quantity: item.quantity,
    lineTotal: item.lineTotal,
    promotionId: item.promotionTitle ? "auto" : null,
    promotionTitle: item.promotionTitle,
  }));
  const result = evaluateCoupon(coupon, lines, view.subtotal, view.shipping);
  if (!result.valid) return { ok: false, error: result.message ?? "این کد قابل استفاده نیست." };
  if (user && coupon.perUserLimit) {
    const used = await getPromotionUsageCount(coupon.id, user.id);
    if (used >= coupon.perUserLimit) return { ok: false, error: "شما قبلاً از این کد در سقف مجاز استفاده کرده‌اید." };
  }

  const jar = await cookies();
  jar.set(COUPON_COOKIE, coupon.code!, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });

  revalidatePath("/cart");
  revalidatePath("/checkout");
  return { ok: true, message: "کد تخفیف اعمال شد." };
}

export async function removeCouponAction(): Promise<CartActionState> {
  const jar = await cookies();
  jar.delete(COUPON_COOKIE);
  revalidatePath("/cart");
  revalidatePath("/checkout");
  return { ok: true };
}
