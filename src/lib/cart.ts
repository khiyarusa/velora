import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { CART_COOKIE, COUPON_COOKIE, CART_DAYS } from "@/lib/constants";
import { getSessionUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { shippingCost } from "@/lib/orders";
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

export type CartLine = {
  id: string;
  productId: string;
  variantId: string;
  categoryId: string;
  slug: string;
  name: string;
  variantName: string;
  image: string;
  imageAlt: string;
  unitPrice: number;
  originalUnitPrice: number;
  compareAtPrice: number | null;
  productDiscount: number;
  promotionTitle: string | null;
  quantity: number;
  stock: number;
  lineTotal: number;
  originalLineTotal: number;
  available: boolean;
  issue: string | null;
};

export type CartView = {
  cartId: string | null;
  items: CartLine[];
  count: number;
  subtotal: number;
  originalSubtotal: number;
  productDiscount: number;
  discount: number;
  couponDiscount: number;
  orderDiscount: number;
  shippingDiscount: number;
  shipping: number;
  tax: number;
  total: number;
  couponCode: string | null;
  couponTitle: string | null;
  couponMessage: string | null;
  appliedPromotions: AppliedPromotion[];
  hasIssues: boolean;
  shippingThreshold: number;
  freeShipping: boolean;
};

const emptyView = (threshold = 1_500_000): CartView => ({
  cartId: null,
  items: [],
  count: 0,
  subtotal: 0,
  originalSubtotal: 0,
  productDiscount: 0,
  discount: 0,
  couponDiscount: 0,
  orderDiscount: 0,
  shippingDiscount: 0,
  shipping: 0,
  tax: 0,
  total: 0,
  couponCode: null,
  couponTitle: null,
  couponMessage: null,
  appliedPromotions: [],
  hasIssues: false,
  shippingThreshold: threshold,
  freeShipping: false,
});

function shippingConfig(settings: Record<string, string>) {
  return {
    standardShipping: Number(settings["shipping.standard"]) || 49_000,
    expressShipping: Number(settings["shipping.express"]) || 89_000,
    freeShippingThreshold: Number(settings["shipping.freeThreshold"]) || 1_500_000,
    taxRate: Number(settings["tax.rate"]) || 0,
  };
}

const cartInclude = {
  items: {
    orderBy: { createdAt: "asc" as const },
    include: {
      product: {
        include: {
          category: { select: { parentId: true } },
          images: { orderBy: { sortOrder: "asc" as const }, take: 1 },
        },
      },
      variant: true,
    },
  },
};

async function findCart(token: string | undefined, userId: string | undefined) {
  if (token) {
    const cart = await db.cart.findUnique({ where: { token }, include: cartInclude });
    if (cart) return cart;
  }
  if (userId) {
    return db.cart.findFirst({ where: { userId }, include: cartInclude, orderBy: { updatedAt: "desc" } });
  }
  return null;
}

export async function getCartView(): Promise<CartView> {
  const [jar, user, settings, promotions] = await Promise.all([cookies(), getSessionUser(), getSettings(), getStorePromotions()]);
  const threshold = Number(settings["shipping.freeThreshold"]) || 1_500_000;
  const token = jar.get(CART_COOKIE)?.value;
  const cart = await findCart(token, user?.id);

  if (!cart) return emptyView(threshold);

  const items: CartLine[] = cart.items.map((item) => {
    const issue = item.product.status !== "ACTIVE" || !item.product.isActive
      ? "این محصول دیگر در فروشگاه عرضه نمی‌شود."
      : !item.variant.isActive
        ? "این تنوع دیگر موجود نیست."
        : item.variant.stock <= 0
          ? "این محصول ناموجود است."
          : item.quantity > item.variant.stock
            ? `فقط ${item.variant.stock} عدد در انبار موجود است.`
            : null;
    const pricing = priceVariant({ ...item.product, categoryParentId: item.product.category?.parentId ?? null }, item.variant, promotions);
    return {
      id: item.id,
      productId: item.productId,
      variantId: item.variantId,
      categoryId: item.product.categoryId,
      slug: item.product.slug,
      name: item.product.name,
      variantName: item.variant.name,
      image: item.product.images[0]?.url ?? "/images/products/serum-vitamin-c.jpg",
      imageAlt: item.product.images[0]?.alt ?? item.product.name,
      unitPrice: pricing.price,
      originalUnitPrice: pricing.originalPrice,
      compareAtPrice: pricing.compareAtPrice,
      productDiscount: pricing.discount,
      promotionTitle: pricing.promotion?.title ?? null,
      quantity: item.quantity,
      stock: item.variant.stock,
      lineTotal: pricing.price * item.quantity,
      originalLineTotal: pricing.originalPrice * item.quantity,
      available: !issue,
      issue,
    };
  });

  const available = items.filter((item) => item.available);
  const subtotal = available.reduce((sum, item) => sum + item.lineTotal, 0);
  const originalSubtotal = available.reduce((sum, item) => sum + item.originalLineTotal, 0);
  const productDiscount = originalSubtotal - subtotal;
  const promoLines: PromotionLine[] = available.map((item) => ({
    productId: item.productId,
    categoryId: item.categoryId,
    unitPrice: item.unitPrice,
    originalUnitPrice: item.originalUnitPrice,
    quantity: item.quantity,
    lineTotal: item.lineTotal,
    promotionId: item.promotionTitle ? "auto" : null,
    promotionTitle: item.promotionTitle,
  }));

  const config = shippingConfig(settings);
  const baseShipping = shippingCost(subtotal, "standard", config);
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
  const orderDiscount = (automaticScope === "ORDER" ? automaticAmount : 0)
    + (couponScope && couponScope !== "SHIPPING" ? couponAmount : 0);
  const shipping = Math.max(0, baseShipping - shippingDiscount);
  const discount = orderDiscount;
  const tax = Math.round(((subtotal - discount) * config.taxRate) / 100);
  const total = Math.max(0, subtotal - discount + shipping + tax);

  const appliedMap = new Map<string, AppliedPromotion>();
  for (const item of available) {
    if (item.promotionTitle) {
      appliedMap.set(`product:${item.promotionTitle}`, { id: `product:${item.promotionTitle}`, title: item.promotionTitle, amount: 0, scope: "PRODUCTS" });
    }
  }
  if (automaticAmount > 0 && automaticOrder) {
    appliedMap.set(automaticOrder.promotion.id, {
      id: automaticOrder.promotion.id,
      title: automaticOrder.promotion.title ?? automaticOrder.promotion.internalName ?? "کمپین فروشگاه",
      amount: automaticAmount,
      scope: automaticOrder.promotion.scope,
    });
  }
  if (couponEval.valid && couponEval.promotion) {
    appliedMap.set(couponEval.promotion.id, {
      id: couponEval.promotion.id,
      title: couponEval.promotion.title ?? couponEval.promotion.internalName ?? couponEval.promotion.code ?? "کد تخفیف",
      amount: couponAmount,
      scope: couponEval.promotion.scope,
    });
  }

  return {
    cartId: cart.id,
    items,
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal,
    originalSubtotal,
    productDiscount,
    discount,
    couponDiscount: couponEval.valid && couponScope !== "SHIPPING" ? couponAmount : 0,
    orderDiscount: orderDiscount - (couponScope && couponScope !== "SHIPPING" ? couponAmount : 0),
    shippingDiscount,
    shipping,
    tax,
    total,
    couponCode: couponEval.valid ? coupon?.code ?? null : null,
    couponTitle: couponEval.valid ? couponEval.label : null,
    couponMessage: couponEval.message,
    appliedPromotions: [...appliedMap.values()],
    hasIssues: items.some((item) => !item.available),
    shippingThreshold: threshold,
    freeShipping: shipping === 0 && subtotal > 0,
  };
}

export async function getCartCount(): Promise<number> {
  const [jar, user] = await Promise.all([cookies(), getSessionUser()]);
  const token = jar.get(CART_COOKIE)?.value;
  const cart = await findCart(token, user?.id);
  if (!cart) return 0;
  return cart.items.reduce((sum, item) => sum + item.quantity, 0);
}

/** Server actions only: creates or resolves the active cart and writes the cookie. */
export async function getOrCreateCart() {
  const jar = await cookies();
  const user = await getSessionUser();
  const token = jar.get(CART_COOKIE)?.value;
  const cookieToken = token && token.length > 10 ? token : randomBytes(24).toString("base64url");

  let cart = token ? await db.cart.findUnique({ where: { token }, include: cartInclude }) : null;
  const userCart = user ? await db.cart.findFirst({ where: { userId: user.id }, include: cartInclude }) : null;

  if (userCart && cart && userCart.id !== cart.id) {
    for (const item of cart.items) {
      const variant = await db.productVariant.findUnique({ where: { id: item.variantId } });
      if (!variant || !variant.isActive) continue;
      const existing = userCart.items.find((row) => row.variantId === item.variantId);
      const quantity = Math.min(variant.stock, (existing?.quantity ?? 0) + item.quantity);
      if (existing) {
        await db.cartItem.update({ where: { id: existing.id }, data: { quantity } });
      } else if (quantity > 0) {
        await db.cartItem.create({
          data: { cartId: userCart.id, productId: item.productId, variantId: item.variantId, quantity },
        });
      }
    }
    await db.cart.delete({ where: { id: cart.id } });
    cart = await db.cart.findUnique({ where: { id: userCart.id }, include: cartInclude });
  } else if (userCart) {
    cart = userCart;
  }

  if (!cart) {
    cart = await db.cart.create({
      data: { token: cookieToken, userId: user?.id ?? null },
      include: cartInclude,
    });
  }

  if (!cart.token) {
    cart = await db.cart.update({ where: { id: cart.id }, data: { token: cookieToken }, include: cartInclude });
  }

  if (user && !cart.userId) {
    cart = await db.cart.update({ where: { id: cart.id }, data: { userId: user.id }, include: cartInclude });
  }

  jar.set(CART_COOKIE, cart.token!, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CART_DAYS * 24 * 60 * 60,
  });

  return cart;
}

export async function clearCart() {
  const jar = await cookies();
  const token = jar.get(CART_COOKIE)?.value;
  if (token) {
    const cart = await db.cart.findUnique({ where: { token } });
    if (cart) await db.cartItem.deleteMany({ where: { cartId: cart.id } });
  }
  jar.delete(CART_COOKIE);
  jar.delete(COUPON_COOKIE);
}
