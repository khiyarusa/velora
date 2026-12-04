import { cn } from "@/lib/utils";

type WordmarkProps = {
  className?: string;
  monogram?: boolean;
  showTagline?: boolean;
  size?: "sm" | "md" | "lg";
  tone?: "default" | "inverse";
};

const sizeMap = {
  sm: { latin: "text-[17px]", fa: "text-[11px]", mark: "h-8 w-8", tagline: "text-[11px]" },
  md: { latin: "text-[23px]", fa: "text-[11px]", mark: "h-10 w-10", tagline: "text-[11px]" },
  lg: { latin: "text-[36px] sm:text-[48px]", fa: "text-[14px] sm:text-[16px]", mark: "h-16 w-16", tagline: "text-[12px]" },
};

/** A three-petal bloom: the A of AZIN drawn as a flower opening. */
export function Monogram({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden fill="none">
      <path
        d="M32 7c5.8 7.4 8.7 15.3 8.7 23.4 0 9.1-3 16.7-8.7 23.6-5.7-6.9-8.7-14.5-8.7-23.6C23.3 22.3 26.2 14.4 32 7Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M31 30c-7.7-1.4-14.6 1.1-20.5 7.4 6.2 6 13.4 7.7 21.5 5.2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M33 30c7.7-1.4 14.6 1.1 20.5 7.4-6.2 6-13.4 7.7-21.5 5.2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="32" cy="39" r="2.4" fill="currentColor" />
    </svg>
  );
}

export function Wordmark({ className, monogram = true, showTagline = false, size = "md", tone = "default" }: WordmarkProps) {
  const scale = sizeMap[size];
  const inverse = tone === "inverse";
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      {monogram ? <Monogram className={cn("shrink-0 text-accent", scale.mark)} /> : null}
      <span className="flex flex-col items-start leading-none">
        <span className={cn("wordmark", inverse ? "text-paper" : "text-ink", scale.latin)}>AZIN</span>
        <span className={cn("wordmark-fa mt-1 tracking-[0.22em]", inverse ? "text-paper/70" : "text-accent", scale.fa)}>آذین</span>
        {showTagline ? (
          <span className={cn("mt-2 font-body tracking-normal", inverse ? "text-paper/60" : "text-muted", scale.tagline)}>
            زیبایی، هر روز تازه.
          </span>
        ) : null}
      </span>
    </span>
  );
}
