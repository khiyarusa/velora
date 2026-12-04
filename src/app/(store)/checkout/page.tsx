import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCartView } from "@/lib/cart";
import { getSessionUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { getShippingMethods } from "@/lib/shipping";
import { db } from "@/lib/db";
import { Breadcrumbs } from "@/components/ui/primitives";
import { CheckoutForm } from "@/components/store/checkout-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تسویه حساب",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const [cart, user, settings, shipping] = await Promise.all([
    getCartView(),
    getSessionUser(),
    getSettings(),
    getShippingMethods(),
  ]);

  if (cart.items.length === 0) redirect("/cart");
  if (cart.hasIssues) redirect("/cart");

  const address = user
    ? await db.address.findFirst({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] })
    : null;

  const defaults = {
    email: user?.email ?? "",
    fullName: address?.fullName ?? user?.name ?? "",
    phone: address?.phone ?? user?.phone ?? "",
    province: address?.province ?? "تهران",
    city: address?.city ?? "",
    postalCode: address?.postalCode ?? "",
    line1: address?.line1 ?? "",
    line2: address?.line2 ?? "",
  };

  return (
    <div className="container py-8 sm:py-12">
      <Breadcrumbs items={[{ label: "سبد خرید", href: "/cart" }, { label: "تسویه حساب" }]} />
      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl">تسویه حساب</h1>
          <p className="mt-2 text-sm text-ink-2">اطلاعات تحویل و پرداخت شبیه‌سازی‌شده را کامل کنید.</p>
        </div>
        {!user ? (
          <p className="text-xs text-muted">
            حساب دارید؟ <a href="/auth/login?next=/checkout" className="link">ورود</a> برای پر شدن خودکار اطلاعات.
          </p>
        ) : null}
      </div>

      <div className="mt-10">
        <CheckoutForm
          lines={cart.items.map((item) => ({
            name: item.name,
            variantName: item.variantName,
            quantity: item.quantity,
            lineTotal: item.lineTotal,
            originalLineTotal: item.originalLineTotal,
            promotionTitle: item.promotionTitle,
          }))}
          subtotal={cart.subtotal}
          originalSubtotal={cart.originalSubtotal}
          productDiscount={cart.productDiscount}
          discount={cart.discount}
          couponCode={cart.couponCode}
          shippingOptions={[shipping.standard, shipping.express]}
          shippingZero={cart.shipping === 0}
          freeShippingThreshold={Number(settings["shipping.freeThreshold"]) || 1_500_000}
          taxRate={Number(settings["tax.rate"]) || 0}
          appliedPromotions={cart.appliedPromotions.map((promotion) => promotion.title)}
          defaults={defaults}
        />
      </div>
    </div>
  );
}
