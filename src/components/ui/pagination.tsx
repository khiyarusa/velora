import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toPersianDigits } from "@/lib/text";
import { cn } from "@/lib/utils";

export function Pagination({
  page,
  totalPages,
  buildHref,
  className,
}: {
  page: number;
  totalPages: number;
  buildHref: (page: number) => string;
  className?: string;
}) {
  if (totalPages <= 1) return null;
  const pages = new Set<number>([1, totalPages, page, page - 1, page + 1].filter((p) => p >= 1 && p <= totalPages));
  const sorted = [...pages].sort((a, b) => a - b);

  return (
    <nav aria-label="صفحه‌بندی" className={cn("flex flex-wrap items-center justify-center gap-1.5", className)}>
      <Link
        href={buildHref(Math.max(1, page - 1))}
        aria-disabled={page === 1}
        className={cn("icon-btn border-rule", page === 1 && "pointer-events-none opacity-40")}
        aria-label="صفحهٔ قبل"
      >
        <ChevronRight className="h-4 w-4" />
      </Link>
      {sorted.map((item, index) => {
        const previous = sorted[index - 1];
        const gap = previous && item - previous > 1;
        return (
          <span key={item} className="flex items-center gap-1.5">
            {gap ? <span className="px-1 text-xs text-muted">…</span> : null}
            <Link
              href={buildHref(item)}
              aria-current={item === page ? "page" : undefined}
              className={cn(
                "flex h-10 min-w-10 items-center justify-center border px-3 text-sm transition-colors",
                item === page ? "border-ink bg-ink text-paper" : "border-rule hover:border-ink",
              )}
            >
              {toPersianDigits(item)}
            </Link>
          </span>
        );
      })}
      <Link
        href={buildHref(Math.min(totalPages, page + 1))}
        aria-disabled={page === totalPages}
        className={cn("icon-btn border-rule", page === totalPages && "pointer-events-none opacity-40")}
        aria-label="صفحهٔ بعد"
      >
        <ChevronLeft className="h-4 w-4" />
      </Link>
    </nav>
  );
}
