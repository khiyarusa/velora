"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function StoreError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container flex min-h-[60svh] flex-col items-center justify-center py-20 text-center">
      <p className="font-display text-5xl text-accent">خطا</p>
      <h1 className="mt-4 text-3xl">چیزی درست پیش نرفت</h1>
      <p className="mt-3 max-w-md text-sm text-ink-2">لطفاً دوباره تلاش کنید. اگر مشکل ادامه داشت، از طریق تلگرام اطلاع دهید.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="btn btn-primary">تلاش دوباره</button>
        <Link href="/" className="btn">بازگشت به خانه</Link>
      </div>
    </div>
  );
}
