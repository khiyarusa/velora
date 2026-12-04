import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { db } from "@/lib/db";
import { toPersianDigits } from "@/lib/text";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "کالکسیون‌ها",
  description: "کالکسیون‌های ولورا بر اساس نیاز پوست و روتین روزانه.",
  alternates: { canonical: "/collections" },
};

export default async function CollectionsPage() {
  const collections = await db.collection.findMany({
    where: { isActive: true },
    orderBy: [{ kind: "asc" }, { sortOrder: "asc" }],
    include: { _count: { select: { products: true } } },
  });

  return (
    <div className="container py-12 sm:py-16">
      <div className="max-w-2xl">
        <h1>کالکسیون‌ها</h1>
        <p className="lead mt-4">از نیاز پوست شروع کنید، نه از قفسه. کالکسیون‌ها برای انتخاب سریع‌تر چیده شده‌اند.</p>
      </div>

      <div className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {collections.map((collection) => (
          <Link key={collection.id} href={`/collections/${collection.slug}`} className="group">
            <div className="relative aspect-[4/3] overflow-hidden border border-rule bg-paper-2">
              <Image
                src={collection.imageUrl ?? "/images/products/serum-vitamin-c.jpg"}
                alt={collection.title}
                width={800}
                height={600}
                sizes="(max-width: 640px) 100vw, 33vw"
                className="h-full w-full object-cover"
              />
            </div>
            <h2 className="mt-4 text-2xl font-normal group-hover:text-accent">{collection.title}</h2>
            <p className="mt-1 line-clamp-2 text-sm text-ink-2">{collection.description}</p>
            <p className="mt-2 text-xs text-muted">
              {collection.kind === "CONCERN" ? "بر اساس نیاز" : collection.kind === "ROUTINE" ? "روتین" : "ادیتوریال"}
              {" "}
              <span className="num">{toPersianDigits(collection._count.products)} محصول</span>
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
