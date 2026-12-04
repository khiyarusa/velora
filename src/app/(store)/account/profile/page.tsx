import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { ProfileForm, PasswordForm } from "@/components/account/account-forms";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "پروفایل و امنیت",
  robots: { index: false, follow: false },
};

export default async function ProfilePage() {
  const user = await requireUser("/account/profile");

  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <section>
        <h2 className="border-b border-ink pb-3 text-2xl">پروفایل</h2>
        <div className="mt-5">
          <ProfileForm name={user.name} phone={user.phone} email={user.email} />
        </div>
      </section>
      <section>
        <h2 className="border-b border-ink pb-3 text-2xl">رمز عبور</h2>
        <p className="mt-4 text-xs leading-6 text-muted">پس از تغییر رمز، نشست‌های فعلی معتبر می‌مانند. برای خروج کامل از دستگاه‌های دیگر، با پشتیبانی تماس بگیرید.</p>
        <div className="mt-5">
          <PasswordForm />
        </div>
      </section>
    </div>
  );
}
