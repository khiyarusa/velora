import { getSettings } from "@/lib/settings";
import { SettingsForm } from "@/components/admin/settings-form";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const settings = await getSettings();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">تنظیمات فروشگاه</h1>
        <p className="mt-1 text-xs text-muted">این مقادیر در هدر، فوتر، محصولات و محاسبهٔ سفارش استفاده می‌شوند.</p>
      </div>
      <SettingsForm settings={settings} />
    </div>
  );
}
