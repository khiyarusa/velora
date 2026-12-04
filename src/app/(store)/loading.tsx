export default function StoreLoading() {
  return (
    <div className="container py-20" aria-busy="true" aria-label="در حال بارگذاری">
      <div className="h-8 w-40 animate-pulse bg-paper-2" />
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="space-y-3">
            <div className="aspect-[4/5] animate-pulse bg-paper-2" />
            <div className="h-4 w-2/3 animate-pulse bg-paper-2" />
            <div className="h-3 w-1/3 animate-pulse bg-paper-2" />
          </div>
        ))}
      </div>
    </div>
  );
}
