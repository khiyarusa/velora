"use client";

import { useActionState } from "react";
import { changePasswordAction, saveAddressAction, updateProfileAction, type ActionState } from "@/server/actions/account";
import { FormStatus } from "@/components/ui/primitives";
import { PROVINCES } from "@/lib/constants";

const initialState: ActionState = null;

export function ProfileForm({ name, phone, email }: { name: string; phone: string | null; email: string }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(updateProfileAction, initialState);
  return (
    <form action={formAction} className="grid gap-4">
      <div className="field">
        <label htmlFor="profile-email">ایمیل</label>
        <input id="profile-email" value={email} className="input opacity-70" dir="ltr" readOnly />
      </div>
      <div className="field">
        <label htmlFor="profile-name">نام و نام خانوادگی</label>
        <input id="profile-name" name="name" defaultValue={name} required className="input" />
      </div>
      <div className="field">
        <label htmlFor="profile-phone">شمارهٔ موبایل (اختیاری)</label>
        <input id="profile-phone" name="phone" defaultValue={phone ?? ""} className="input" dir="ltr" />
      </div>
      <FormStatus state={state} />
      <button type="submit" disabled={pending} className="btn btn-primary justify-self-start">{pending ? "در حال ذخیره" : "ذخیرهٔ پروفایل"}</button>
    </form>
  );
}

export function PasswordForm() {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(changePasswordAction, initialState);
  return (
    <form action={formAction} className="grid gap-4">
      <div className="field">
        <label htmlFor="currentPassword">رمز فعلی</label>
        <input id="currentPassword" name="currentPassword" type="password" required autoComplete="current-password" className="input" dir="ltr" />
      </div>
      <div className="field">
        <label htmlFor="newPassword">رمز جدید</label>
        <input id="newPassword" name="newPassword" type="password" required minLength={8} autoComplete="new-password" className="input" dir="ltr" />
      </div>
      <div className="field">
        <label htmlFor="confirmPassword">تکرار رمز جدید</label>
        <input id="confirmPassword" name="confirmPassword" type="password" required autoComplete="new-password" className="input" dir="ltr" />
      </div>
      <FormStatus state={state} />
      <button type="submit" disabled={pending} className="btn btn-primary justify-self-start">{pending ? "در حال تغییر" : "تغییر رمز عبور"}</button>
    </form>
  );
}

type AddressValues = {
  id?: string;
  fullName?: string;
  phone?: string;
  province?: string;
  city?: string;
  postalCode?: string;
  line1?: string;
  line2?: string | null;
};

export function AddressForm({ address }: { address?: AddressValues }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(saveAddressAction, initialState);

  return (
    <form action={formAction} className="grid gap-4">
      {address?.id ? <input type="hidden" name="id" value={address.id} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="field">
          <label htmlFor="address-name">نام گیرنده</label>
          <input id="address-name" name="fullName" required defaultValue={address?.fullName ?? ""} className="input" autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="address-phone">شمارهٔ موبایل</label>
          <input id="address-phone" name="phone" required defaultValue={address?.phone ?? ""} className="input" dir="ltr" autoComplete="tel" />
        </div>
        <div className="field">
          <label htmlFor="address-province">استان</label>
          <select id="address-province" name="province" className="select" defaultValue={address?.province ?? "تهران"}>
            {PROVINCES.map((province) => <option key={province} value={province}>{province}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="address-city">شهر</label>
          <input id="address-city" name="city" required defaultValue={address?.city ?? ""} className="input" autoComplete="address-level2" />
        </div>
        <div className="field">
          <label htmlFor="address-postal">کد پستی</label>
          <input id="address-postal" name="postalCode" required defaultValue={address?.postalCode ?? ""} className="input" dir="ltr" inputMode="numeric" autoComplete="postal-code" />
        </div>
        <div className="field">
          <label htmlFor="address-line2">واحد و پلاک تکمیلی</label>
          <input id="address-line2" name="line2" defaultValue={address?.line2 ?? ""} className="input" autoComplete="address-line2" />
        </div>
        <div className="field sm:col-span-2">
          <label htmlFor="address-line1">نشانی</label>
          <input id="address-line1" name="line1" required defaultValue={address?.line1 ?? ""} className="input" autoComplete="address-line1" placeholder="خیابان، کوچه، پلاک" />
        </div>
      </div>
      <FormStatus state={state} />
      <button type="submit" disabled={pending} className="btn btn-primary justify-self-start">
        {pending ? "در حال ذخیره" : address?.id ? "ذخیرهٔ تغییرات" : "افزودن نشانی"}
      </button>
    </form>
  );
}
