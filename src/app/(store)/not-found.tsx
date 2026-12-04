import Link from "next/link";
import { Wordmark } from "@/components/brand/wordmark";

export default function StoreNotFound() {
  return (
    <div className="container flex min-h-[60svh] flex-col items-center justify-center py-20 text-center">
      <Wordmark size="md" />
      <p className="mt-8 font-display text-6xl text-accent">۴۰۴</p>
      <h1 className="mt-4 text-3xl">این صفحه پیدا نشد</h1>
      <p className="mt-3 max-w-md text-sm text-ink-2">ممکن است نشانی عوض شده باشد یا محصول دیگر در فروشگاه نباشد.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/shop" className="btn btn-primary">دیدن محصولات</Link>
        <Link href="/" className="btn">بازگشت به خانه</Link>
      </div>
    </div>
  );
}
