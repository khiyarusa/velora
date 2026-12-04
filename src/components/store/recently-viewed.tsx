"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { formatToman } from "@/lib/text";

type RecentItem = {
  slug: string;
  name: string;
  brand: string;
  price: number;
  image: string;
  imageAlt: string;
};

const KEY = "velora_recent_products";

export function RecentlyViewed({ current }: { current: RecentItem }) {
  const [items, setItems] = useState<RecentItem[]>([]);

  useEffect(() => {
    try {
      const stored = JSON.parse(window.localStorage.getItem(KEY) ?? "[]") as RecentItem[];
      const next = [current, ...stored.filter((item) => item.slug !== current.slug)].slice(0, 6);
      window.localStorage.setItem(KEY, JSON.stringify(next));
      setItems(next.filter((item) => item.slug !== current.slug).slice(0, 5));
    } catch {
      // Storage can be blocked; the section simply stays hidden.
    }
  }, [current]);

  if (items.length === 0) return null;

  return (
    <section className="section-tight border-t border-rule">
      <div className="container">
        <div className="mb-8 flex items-end justify-between gap-4">
          <h2 className="text-3xl">بازدیدهای اخیر</h2>
          <span className="hidden text-xs text-muted sm:block">همین‌جا ادامه بده</span>
        </div>
        <ul className="no-scrollbar flex snap-x gap-4 overflow-x-auto pb-2">
          {items.map((item) => (
            <li key={item.slug} className="w-[180px] shrink-0 snap-start sm:w-[220px]">
              <Link href={`/product/${item.slug}`} className="group block">
                <div className="relative aspect-[4/5] overflow-hidden border border-rule bg-paper-2">
                  <Image src={item.image} alt={item.imageAlt} width={440} height={550} className="h-full w-full object-cover" />
                </div>
                <p className="mt-2 text-[11px] text-muted">{item.brand}</p>
                <p className="mt-0.5 text-sm">{item.name}</p>
                <p className="mt-1 num text-xs text-ink-2">{formatToman(item.price)}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
