"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser, hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import { addressSchema, firstError, passwordChangeSchema, profileSchema, reviewSchema } from "@/lib/validation";
import { recomputeProductRating } from "@/lib/reviews";

export type ActionState = { ok?: boolean; error?: string; success?: string } | null;

export async function toggleWishlistAction(productId: string): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) {
    const product = await db.product.findUnique({ where: { id: productId }, select: { slug: true } });
    redirect(`/auth/login?next=${encodeURIComponent(`/product/${product?.slug ?? ""}`)}`);
  }

  const product = await db.product.findUnique({ where: { id: productId }, select: { slug: true } });
  if (!product) return { ok: false, error: "محصول پیدا نشد." };

  const existing = await db.wishlist.findUnique({
    where: { userId_productId: { userId: user.id, productId } },
  });

  if (existing) {
    await db.wishlist.delete({ where: { id: existing.id } });
  } else {
    await db.wishlist.create({ data: { userId: user.id, productId } });
  }

  revalidatePath(`/product/${product.slug}`);
  revalidatePath("/account/wishlist");
  revalidatePath("/", "layout");
  return { ok: true, success: existing ? "از علاقه‌مندی‌ها حذف شد." : "به علاقه‌مندی‌ها اضافه شد." };
}

export async function saveAddressAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("/account/addresses");
  const parsed = addressSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
    province: formData.get("province"),
    city: formData.get("city"),
    postalCode: formData.get("postalCode"),
    line1: formData.get("line1"),
    line2: formData.get("line2") || "",
  });
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };

  const id = String(formData.get("id") ?? "");
  if (id) {
    const address = await db.address.findFirst({ where: { id, userId: user.id } });
    if (!address) return { ok: false, error: "این نشانی پیدا نشد." };
    await db.address.update({
      where: { id },
      data: { ...parsed.data, line2: parsed.data.line2 || null },
    });
  } else {
    const count = await db.address.count({ where: { userId: user.id } });
    if (count >= 8) return { ok: false, error: "حداکثر ۸ نشانی می‌توانید ذخیره کنید." };
    await db.address.create({
      data: {
        ...parsed.data,
        line2: parsed.data.line2 || null,
        userId: user.id,
        isDefault: count === 0,
      },
    });
  }

  revalidatePath("/account/addresses");
  revalidatePath("/checkout");
  return { ok: true, success: id ? "نشانی به‌روزرسانی شد." : "نشانی ذخیره شد." };
}

export async function deleteAddressAction(formData: FormData): Promise<ActionState> {
  const user = await requireUser("/account/addresses");
  const id = String(formData.get("id") ?? "");
  const address = await db.address.findFirst({ where: { id, userId: user.id } });
  if (!address) return { ok: false, error: "این نشانی پیدا نشد." };

  await db.address.delete({ where: { id } });
  if (address.isDefault) {
    const next = await db.address.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "asc" } });
    if (next) await db.address.update({ where: { id: next.id }, data: { isDefault: true } });
  }
  revalidatePath("/account/addresses");
  return { ok: true, success: "نشانی حذف شد." };
}

export async function setDefaultAddressAction(formData: FormData): Promise<ActionState> {
  const user = await requireUser("/account/addresses");
  const id = String(formData.get("id") ?? "");
  const address = await db.address.findFirst({ where: { id, userId: user.id } });
  if (!address) return { ok: false, error: "این نشانی پیدا نشد." };

  await db.$transaction([
    db.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } }),
    db.address.update({ where: { id }, data: { isDefault: true } }),
  ]);
  revalidatePath("/account/addresses");
  return { ok: true, success: "نشانی پیش‌فرض تغییر کرد." };
}

export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("/account/profile");
  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone") || "",
  });
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };

  await db.user.update({
    where: { id: user.id },
    data: { name: parsed.data.name, phone: parsed.data.phone || null },
  });
  revalidatePath("/account/profile");
  revalidatePath("/", "layout");
  return { ok: true, success: "پروفایل ذخیره شد." };
}

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("/account/profile");
  const parsed = passwordChangeSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };

  const row = await db.user.findUnique({ where: { id: user.id }, select: { passwordHash: true } });
  if (!row || !(await verifyPassword(parsed.data.currentPassword, row.passwordHash))) {
    return { ok: false, error: "رمز فعلی درست نیست." };
  }

  await db.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(parsed.data.newPassword) },
  });
  return { ok: true, success: "رمز عبور تغییر کرد." };
}

export async function submitReviewAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser(`/product/${String(formData.get("slug") ?? "")}`);
  const parsed = reviewSchema.safeParse({
    productId: formData.get("productId"),
    rating: formData.get("rating"),
    title: formData.get("title") || "",
    body: formData.get("body"),
  });
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };

  const product = await db.product.findUnique({ where: { id: parsed.data.productId }, select: { slug: true } });
  if (!product) return { ok: false, error: "محصول پیدا نشد." };

  const existing = await db.review.findUnique({
    where: { productId_userId: { productId: parsed.data.productId, userId: user.id } },
  });

  if (existing) {
    await db.review.update({
      where: { id: existing.id },
      data: {
        rating: parsed.data.rating,
        title: parsed.data.title || null,
        body: parsed.data.body,
        isApproved: false,
        isDemo: false,
      },
    });
  } else {
    await db.review.create({
      data: {
        productId: parsed.data.productId,
        userId: user.id,
        rating: parsed.data.rating,
        title: parsed.data.title || null,
        body: parsed.data.body,
        isApproved: false,
      },
    });
  }

  await recomputeProductRating(parsed.data.productId);
  revalidatePath(`/product/${product.slug}`);
  revalidatePath("/account/reviews");
  revalidatePath("/admin/reviews");
  return {
    ok: true,
    success: existing ? "نظر شما ویرایش شد و برای بازبینی در انتظار است." : "نظر شما ثبت شد و پس از بازبینی منتشر می‌شود.",
  };
}

export async function cancelOrderAction(orderId: string): Promise<ActionState> {
  const user = await requireUser("/account/orders");
  const order = await db.order.findFirst({
    where: { id: orderId, userId: user.id },
    include: { payments: true },
  });
  if (!order) return { ok: false, error: "این سفارش پیدا نشد." };
  if (!["PENDING", "AWAITING_PAYMENT"].includes(order.status)) {
    return { ok: false, error: "در این مرحله امکان لغو سفارش از حساب کاربری نیست. با پشتیبانی تماس بگیرید." };
  }

  await db.$transaction([
    db.order.update({ where: { id: order.id }, data: { status: "CANCELLED" } }),
    db.orderEvent.create({ data: { orderId: order.id, status: "CANCELLED", note: "سفارش توسط مشتری لغو شد." } }),
    db.payment.updateMany({ where: { orderId: order.id, status: "PENDING" }, data: { status: "FAILED" } }),
  ]);

  revalidatePath("/account/orders");
  revalidatePath(`/account/orders/${order.number}`);
  revalidatePath("/admin/orders");
  return { ok: true, success: "سفارش لغو شد." };
}

export async function subscribeNewsletterAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const raw = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) return { ok: false, error: "ایمیل معتبر وارد کنید." };

  await db.newsletterSubscriber.upsert({
    where: { email: raw },
    create: { email: raw },
    update: {},
  });
  return { ok: true, success: "ایمیل شما ثبت شد. از همراهی‌تان سپاسگزاریم." };
}
