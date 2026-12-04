import { db } from "@/lib/db";
import { formatDate } from "@/lib/text";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  const logs = await db.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { actor: { select: { name: true, email: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">گزارش رویدادها</h1>
        <p className="mt-1 text-xs text-muted">تغییرات حساس مدیریتی؛ ۱۰۰ رویداد آخر.</p>
      </div>
      <div className="admin-table-wrap border border-rule bg-card">
        <table className="table min-w-[760px]">
          <thead><tr><th>زمان</th><th>مدیر</th><th>عملیات</th><th>موجودیت</th><th>جزئیات</th></tr></thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="text-[11px] text-muted">{formatDate(log.createdAt, true)}</td>
                <td className="text-xs">{log.actor?.name ?? "سیستم"}<span className="mt-0.5 block text-[10px] text-muted" dir="ltr">{log.actor?.email ?? ""}</span></td>
                <td className="text-xs" dir="ltr">{log.action}</td>
                <td className="text-xs">{log.entity} <span className="text-muted">{log.entityId ?? ""}</span></td>
                <td className="max-w-64 truncate text-[11px] text-muted" dir="ltr">{log.meta ? JSON.stringify(log.meta) : "ثبت نشده"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {logs.length === 0 ? <p className="p-6 text-sm text-muted">رویدادی ثبت نشده است.</p> : null}
      </div>
    </div>
  );
}
