"use client";

import { useActionState } from "react";
import { saveSettingsAction, type AdminState } from "@/server/actions/admin";
import { FormStatus } from "@/components/ui/primitives";

const groups: Array<{ title: string; fields: Array<{ key: string; label: string; type?: "number" | "url" | "textarea"; hint?: string }> }> = [
  {
    title: "فروشگاه",
    fields: [
      { key: "store.name", label: "نام فروشگاه" },
      { key: "store.slogan", label: "شعار" },
      { key: "store.description", label: "توضیح کوتاه", type: "textarea" },
      { key: "store.announcement", label: "متن نوار اعلان" },
    ],
  },
  {
    title: "تماس",
    fields: [
      { key: "store.email", label: "ایمیل", type: "url" },
      { key: "store.phone", label: "تلفن" },
      { key: "store.address", label: "نشانی" },
      { key: "store.hours", label: "ساعات پاسخ‌گویی" },
      { key: "store.instagram", label: "اینستاگرام" },
      { key: "store.telegram", label: "تلگرام" },
    ],
  },
  {
    title: "ارسال و مالیات",
    fields: [
      { key: "shipping.standard", label: "هزینهٔ ارسال استاندارد (تومان)", type: "number" },
      { key: "shipping.express", label: "هزینهٔ ارسال سریع (تومان)", type: "number" },
      { key: "shipping.freeThreshold", label: "آستانهٔ ارسال رایگان (تومان)", type: "number" },
      { key: "shipping.standardDays", label: "زمان ارسال استاندارد" },
      { key: "shipping.expressDays", label: "زمان ارسال سریع" },
      { key: "tax.rate", label: "نرخ مالیات (٪)", type: "number" },
      { key: "returns.days", label: "مهلت بازگشت (روز)", type: "number" },
    ],
  },
  {
    title: "واحد پول",
    fields: [
      { key: "currency.code", label: "کد واحد پول" },
      { key: "currency.label", label: "نام واحد پول" },
      { key: "currency.symbol", label: "نماد" },
    ],
  },
  {
    title: "SEO صفحهٔ اصلی",
    fields: [
      { key: "seo.title", label: "عنوان متا" },
      { key: "seo.description", label: "توضیح متا", type: "textarea" },
    ],
  },
];

export function SettingsForm({ settings }: { settings: Record<string, string> }) {
  const [state, formAction, pending] = useActionState<AdminState, FormData>(saveSettingsAction, null);

  return (
    <form action={formAction} className="space-y-6">
      <FormStatus state={state} />
      {groups.map((group) => (
        <section key={group.title} className="border border-rule bg-card p-5">
          <h2 className="text-lg">{group.title}</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {group.fields.map((field) => (
              <div key={field.key} className={`field ${field.type === "textarea" ? "sm:col-span-2" : ""}`}>
                <label htmlFor={field.key}>{field.label}</label>
                {field.type === "textarea" ? (
                  <textarea id={field.key} name={field.key} defaultValue={settings[field.key] ?? ""} className="textarea" rows={3} />
                ) : (
                  <input id={field.key} name={field.key} type={field.type ?? "text"} defaultValue={settings[field.key] ?? ""} className="input" dir={field.type === "number" ? "ltr" : undefined} />
                )}
              </div>
            ))}
          </div>
        </section>
      ))}
      <div className="sticky bottom-4 flex justify-end">
        <button type="submit" disabled={pending} className="btn btn-primary">{pending ? "در حال ذخیره" : "ذخیرهٔ تنظیمات"}</button>
      </div>
    </form>
  );
}
