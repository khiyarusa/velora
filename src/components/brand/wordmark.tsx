import { cn } from "@/lib/utils";

type WordmarkProps = {
  className?: string;
  monogram?: boolean;
  showTagline?: boolean;
  size?: "sm" | "md" | "lg";
};

const sizeMap = {
  sm: { text: "text-[17px]", mark: "h-7 w-7", tagline: "text-[9px]" },
  md: { text: "text-[23px]", mark: "h-9 w-9", tagline: "text-[10px]" },
  lg: { text: "text-[34px] sm:text-[44px]", mark: "h-14 w-14", tagline: "text-[12px]" },
};

export function Monogram({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden fill="none">
      <path
        d="M32 7c10 8 15 17 15 25S42 55 32 57c-10-2-15-17-15-25S22 15 32 7Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path d="M22.5 24.5 32 42l9.5-17.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Wordmark({ className, monogram = true, showTagline = false, size = "md" }: WordmarkProps) {
  const scale = sizeMap[size];
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      {monogram ? <Monogram className={scale.mark} /> : null}
      <span className="flex flex-col items-start leading-none">
        <span className={cn("wordmark text-ink", scale.text)}>VELORA</span>
        {showTagline ? <span className={cn("mt-1.5 font-body tracking-normal text-muted", scale.tagline)}>زیبایی، امضای توست.</span> : null}
      </span>
    </span>
  );
}
