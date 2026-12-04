export default function AdminLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="در حال بارگذاری پنل">
      <div className="skeleton h-9 w-56" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => <div key={index} className="skeleton h-28" />)}
      </div>
      <div className="skeleton h-96" />
    </div>
  );
}
