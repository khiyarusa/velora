"use client";

import { useState } from "react";
import Image from "next/image";
import { Expand, X } from "lucide-react";
import { cn } from "@/lib/utils";

type GalleryImage = { id: string; url: string; alt: string };

export function ProductGallery({ images, productName }: { images: GalleryImage[]; productName: string }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const current = images[active] ?? images[0];

  if (!current) return null;

  return (
    <div>
      <div className="relative border border-rule bg-paper-2 p-2 sm:p-3">
        <button
          type="button"
          onClick={() => setZoom(true)}
          className="group relative block aspect-[4/5] w-full overflow-hidden bg-paper-2"
          aria-label={`بزرگ‌کردن تصویر ${productName}`}
        >
          <Image
            src={current.url}
            alt={current.alt}
            width={1200}
            height={1500}
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="h-full w-full object-cover"
          />
          <span className="absolute bottom-3 end-3 flex h-9 w-9 items-center justify-center border border-rule bg-paper/90 text-ink">
            <Expand className="h-4 w-4" strokeWidth={1.5} />
          </span>
        </button>
      </div>

      {images.length > 1 ? (
        <div className="mt-3 grid grid-cols-5 gap-2">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`تصویر ${index + 1}`}
              aria-current={index === active}
              className={cn("aspect-[4/5] overflow-hidden border bg-paper-2 p-0.5", index === active ? "border-ink" : "border-rule hover:border-muted")}
            >
              <Image src={image.url} alt={image.alt} width={240} height={300} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}

      {zoom ? (
        <div className="fixed inset-0 z-[500] flex items-center justify-center bg-ink/80 p-4" role="dialog" aria-modal="true" aria-label="نمای بزرگ تصویر">
          <button type="button" className="absolute inset-0 cursor-zoom-out" onClick={() => setZoom(false)} aria-label="بستن تصویر" />
          <div className="relative max-h-[92vh] max-w-4xl overflow-hidden border border-paper/20">
            <Image src={current.url} alt={current.alt} width={1200} height={1500} className="max-h-[92vh] w-auto object-contain" />
            <button type="button" onClick={() => setZoom(false)} className="absolute end-3 top-3 icon-btn bg-paper" aria-label="بستن تصویر">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
