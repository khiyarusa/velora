import Link from "next/link";
import { Star } from "lucide-react";
import { discountPercent, formatToman } from "@/lib/text";
import { cn } from "@/lib/utils";

export function Price({
  price,
  compareAtPrice,
  className,
  size = "md",
}: {
  price: number;
  compareAtPrice?: number | null;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const percent = discountPercent(price, compareAtPrice);
  const sizes = {
    sm: "text-sm",
    md: "text-[15px]",
    lg: "text-2xl",
  } as const;

  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2.5 gap-y-1", className)}>
      <span className={cn("num font-medium text-ink", sizes[size])}>{formatToman(price)}</span>
      {percent ? (
        <>
          <span className="num text-xs text-muted line-through decoration-muted/60">{formatToman(compareAtPrice!)}</span>
          <span className="badge badge-accent text-[10px]">{percent}٪ تخفیف</span>
        </>
      ) : null}
    </span>
  );
}

export function Rating({
  value,
  count,
  showCount = true,
  className,
}: {
  value: number;
  count?: number;
  showCount?: boolean;
  className?: string;
}) {
  const rounded = Math.round(value);
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)} aria-label={`امتیاز ${value.toFixed(1)} از ۵`}>
      <span className="flex items-center gap-0.5 text-accent" aria-hidden>
        {Array.from({ length: 5 }).map((_, index) => (
          <Star key={index} className={cn("h-3.5 w-3.5", index < rounded ? "fill-current" : "opacity-25")} strokeWidth={1.5} />
        ))}
      </span>
      {showCount && count ? <span className="num text-xs text-muted">({count})</span> : null}
    </span>
  );
}

export function TextLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn("link-quiet inline-flex items-center text-sm transition-colors hover:text-accent", className)}>
      {children}
    </Link>
  );
}
