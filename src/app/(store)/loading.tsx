export default function StoreLoading() {
  return (
    <div className="container py-20" aria-busy="true" aria-label="در حال بارگذاری">
      <div className="skeleton h-8 w-40" />
      <div className="mt-10 grid grid-cols-1 gap-6 min-[420px]:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="space-y-3">
            <div className="skeleton aspect-[4/5]" />
            <div className="skeleton h-4 w-2/3" />
            <div className="skeleton h-3 w-1/3" />
          </div>
        ))}
      </div>
    </div>
  );
}
