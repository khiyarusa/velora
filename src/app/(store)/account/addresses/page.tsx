import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { AddressForm } from "@/components/account/account-forms";
import { AddressRowActions } from "@/components/account/address-actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "نشانی‌ها",
  robots: { index: false, follow: false },
};

export default async function AddressesPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const user = await requireUser("/account/addresses");
  const { edit } = await searchParams;
  const addresses = await db.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] });
  const editing = edit ? addresses.find((address) => address.id === edit) : undefined;

  return (
    <div>
      <div className="flex items-end justify-between gap-4 border-b border-ink pb-3">
        <h2 className="text-2xl">نشانی‌ها</h2>
        <span className="text-xs text-muted">حداکثر ۸ نشانی</span>
      </div>

      <ul className="mt-4 divide-y divide-rule">
        {addresses.map((address) => (
          <li key={address.id} className="py-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="text-sm leading-7 text-ink-2">
                <p className="text-ink">{address.fullName}</p>
                <p>{address.province}، {address.city}، {address.line1}{address.line2 ? `، ${address.line2}` : ""}</p>
                <p className="text-xs text-muted">کد پستی: <span className="num">{address.postalCode}</span> · <span dir="ltr">{address.phone}</span></p>
              </div>
              <Link href={editing?.id === address.id ? "/account/addresses" : `/account/addresses?edit=${address.id}`} className="link-quiet text-xs">
                {editing?.id === address.id ? "بستن ویرایش" : "ویرایش"}
              </Link>
            </div>
            <div className="mt-3">
              <AddressRowActions id={address.id} isDefault={address.isDefault} />
            </div>
          </li>
        ))}
        {addresses.length === 0 ? <li className="py-5 text-sm text-muted">هنوز نشانی ذخیره نکرده‌اید.</li> : null}
      </ul>

      <div className="mt-8 border-t border-ink pt-6">
        <h3 className="text-xl">{editing ? "ویرایش نشانی" : "افزودن نشانی"}</h3>
        <div className="mt-5">
          <AddressForm
            address={editing ? {
              id: editing.id,
              fullName: editing.fullName,
              phone: editing.phone,
              province: editing.province,
              city: editing.city,
              postalCode: editing.postalCode,
              line1: editing.line1,
              line2: editing.line2,
            } : undefined}
          />
        </div>
      </div>
    </div>
  );
}
