import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { CART_COOKIE, COUPON_COOKIE, CART_DAYS, type ShippingMethod } from "@/lib/constants";
import { getSessionUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { calculateTotals, type CouponLike } from "@/lib/orders";
import { validateCoupon } from "@/lib/orders";

export type CartLine = {
  id: string;
  productId: string;
  variantId: string;
  slug: string;
  name: string;
  variantName: string;
  image: string;
  imageAlt: string;
  unitPrice: number;
  compareAtPrice: number | null;
  quantity: number;
  stock: number;
  lineTotal: number;
  available: boolean;
  issue: string | null;
};

export type CartView = {
  cartId: string | null;
  items: CartLine[];
  count: number;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  couponCode: string | null;
  couponMessage: string | null;
  hasIssues: boolean;
  shippingThreshold: number;
  freeShipping: boolean;
};

const emptyView = (threshold = 1_500_000): CartView => ({
  cartId: null,
  items: [],
  count: 0,
  subtotal: 0,
  discount: 0,
  shipping: 0,
  total: 0,
  couponCode: null,
  couponMessage: null,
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

async function readCoupon(code: string | null, subtotal: number) {
  if (!code) return { coupon: null as CouponLike | null, message: null as string | null, discount: 0 };
  const coupon = await db.coupon.findUnique({ where: { code } });
  if (!coupon) return { coupon: null, message: "این کد تخفیف وجود ندارد.", discount: 0 };
  const result = validateCoupon(coupon, subtotal);
  return {
    coupon: result.valid ? coupon : null,
    message: result.message,
    discount: result.discount,
  };
}

export async function getCartView(): Promise<CartView> {
  const [jar, user, settings] = await Promise.all([cookies(), getSessionUser(), getSettings()]);
  const threshold = Number(settings["shipping.freeThreshold"]) || 1_500_000;
  const token = jar.get(CART_COOKIE)?.value;
  const cart = await findCart(token, user?.id);

  if (!cart) return emptyView(threshold);

  const items: CartLine[] = cart.items.map((item) => {
    const issue = !item.product.isActive
      ? "این محصول دیگر در فروشگاه عرضه نمی‌شود."
      : !item.variant.isActive
        ? "این تنوع دیگر موجود نیست."
        : item.variant.stock <= 0
          ? "این محصول ناموجود است."
          : item.quantity > item.variant.stock
            ? `فقط ${item.variant.stock} عدد در انبار موجود است.`
            : null;

    return {
      id: item.id,
      productId: item.productId,
      variantId: item.variantId,
      slug: item.product.slug,
      name: item.product.name,
      variantName: item.variant.name,
      image: item.product.images[0]?.url ?? "/images/products/serum-vitamin-c.jpg",
      imageAlt: item.product.images[0]?.alt ?? item.product.name,
      unitPrice: item.variant.price,
      compareAtPrice: item.variant.compareAtPrice ?? item.product.compareAtPrice,
      quantity: item.quantity,
      stock: item.variant.stock,
      lineTotal: item.variant.price * item.quantity,
      available: !issue,
      issue,
    };
  });

  const subtotal = items.filter((item) => item.available).reduce((sum, item) => sum + item.lineTotal, 0);
  const code = jar.get(COUPON_COOKIE)?.value ?? null;
  const coupon = await readCoupon(code, subtotal);
  const config = shippingConfig(settings);
  const totals = calculateTotals(subtotal, coupon.coupon, "standard", config);

  return {
    cartId: cart.id,
    items,
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal,
    discount: totals.discount,
    shipping: totals.shipping,
    total: totals.total,
    couponCode: totals.couponCode,
    couponMessage: coupon.message,
    hasIssues: items.some((item) => !item.available),
    shippingThreshold: threshold,
    freeShipping: subtotal >= threshold,
  };
}

export async function getCartCount(): Promise<number> {
  const [jar, user] = await Promise.all([cookies(), getSessionUser()]);
  const token = jar.get(CART_COOKIE)?.value;
  const cart = await findCart(token, user?.id);
  if (!cart) return 0;
  return cart.items.reduce((sum, item) => sum + item.quantity, 0);
}

export async function getAppliedCouponForSubtotal(subtotal: number) {
  const jar = await cookies();
  return readCoupon(jar.get(COUPON_COOKIE)?.value ?? null, subtotal);
}

export function checkoutShipping(
  subtotal: number,
  method: ShippingMethod,
  settings: Record<string, string>,
  coupon: CouponLike | null,
) {
  return calculateTotals(subtotal, coupon, method, shippingConfig(settings));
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
    // Merge the guest cart into the signed-in cart, respecting stock.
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
