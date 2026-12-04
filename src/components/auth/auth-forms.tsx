"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { adminLoginAction, loginAction, registerAction, type AuthState } from "@/server/actions/auth";
import { FormStatus } from "@/components/ui/primitives";

function PasswordField({ id, name, autoComplete }: { id: string; name: string; autoComplete: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        required
        autoComplete={autoComplete}
        className="input pe-11"
        dir="ltr"
        minLength={name === "password" ? 8 : undefined}
      />
      <button
        type="button"
        onClick={() => setVisible((value) => !value)}
        className="absolute end-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center text-muted hover:text-ink"
        aria-label={visible ? "پنهان‌کردن رمز" : "نمایش رمز"}
      >
        {visible ? <EyeOff className="h-4 w-4" strokeWidth={1.5} /> : <Eye className="h-4 w-4" strokeWidth={1.5} />}
      </button>
    </div>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(loginAction, null);

  return (
    <form action={formAction} className="grid gap-5">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <div className="field">
        <label htmlFor="email">ایمیل</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="input" dir="ltr" />
      </div>
      <div className="field">
        <label htmlFor="password">رمز عبور</label>
        <PasswordField id="password" name="password" autoComplete="current-password" />
      </div>
      <FormStatus state={state} />
      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? "در حال ورود" : "ورود به حساب"}
      </button>
      <p className="text-center text-sm text-ink-2">
        حساب ندارید؟ <Link href="/auth/register" className="link">ساخت حساب</Link>
      </p>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(registerAction, null);

  return (
    <form action={formAction} className="grid gap-5">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <div className="field">
        <label htmlFor="name">نام و نام خانوادگی</label>
        <input id="name" name="name" required autoComplete="name" className="input" minLength={2} maxLength={80} />
      </div>
      <div className="field">
        <label htmlFor="email">ایمیل</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="input" dir="ltr" />
      </div>
      <div className="field">
        <label htmlFor="password">رمز عبور</label>
        <PasswordField id="password" name="password" autoComplete="new-password" />
        <p className="text-xs text-muted">حداقل ۸ کاراکتر، شامل حرف و عدد.</p>
      </div>
      <label className="flex items-start gap-2 text-xs text-ink-2">
        <input type="checkbox" required className="mt-0.5 checkbox" />
        <span>
          با <Link href="/pages/terms" className="link">شرایط استفاده</Link> و{" "}
          <Link href="/pages/privacy" className="link">حریم خصوصی</Link> موافقم.
        </span>
      </label>
      <FormStatus state={state} />
      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? "در حال ساخت حساب" : "ساخت حساب"}
      </button>
      <p className="text-center text-sm text-ink-2">
        قبلاً ثبت‌نام کرده‌اید؟ <Link href="/auth/login" className="link">ورود</Link>
      </p>
    </form>
  );
}

export function AdminLoginForm({ requiresTotp = false }: { requiresTotp?: boolean }) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(adminLoginAction, null);

  return (
    <form action={formAction} className="grid gap-5">
      <div className="field">
        <label htmlFor="admin-email">ایمیل مدیر</label>
        <input id="admin-email" name="email" type="email" required autoComplete="username" className="input" dir="ltr" />
      </div>
      <div className="field">
        <label htmlFor="admin-password">رمز عبور</label>
        <PasswordField id="admin-password" name="password" autoComplete="current-password" />
      </div>
      {requiresTotp ? (
        <div className="field">
          <label htmlFor="admin-totp">کد تأیید دومرحله‌ای</label>
          <input id="admin-totp" name="totp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="input text-center tracking-[0.4em]" dir="ltr" placeholder="000000" />
          <p className="text-xs text-muted">کد ۶ رقمی برنامهٔ احراز هویت را وارد کنید.</p>
        </div>
      ) : null}
      <FormStatus state={state} />
      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? "در حال ورود" : "ورود به پنل مدیریت"}
      </button>
      <p className="text-center text-xs text-muted">دسترسی این بخش فقط برای نقش مدیر فعال است.</p>
    </form>
  );
}
