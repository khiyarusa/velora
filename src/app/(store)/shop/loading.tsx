export default function ShopLoading() {
  return (
    <div className="container py-10">
      <div className="grid gap-10 lg:grid-cols-[260px_1fr]">
        <div className="hidden space-y-4 lg:block">
          <div className="skeleton h-6 w-24" />
          {Array.from({ length: 5 }).map((_, index) => <div key={index} className="skeleton h-10 w-full" />)}
        </div>
        <div>
          <div className="skeleton h-10 w-52" />
          <div className="mt-8 grid grid-cols-1 gap-x-4 gap-y-10 min-[420px]:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="space-y-3">
                <div className="skeleton aspect-[4/5] w-full" />
                <div className="skeleton h-4 w-2/3" />
                <div className="skeleton h-3 w-1/3" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
