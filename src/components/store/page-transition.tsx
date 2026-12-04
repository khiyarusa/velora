"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export function StorePageTransition() {
  const pathname = usePathname();

  useEffect(() => {
    const main = document.getElementById("main");
    if (!main) return;
    main.classList.remove("page-enter");
    void main.offsetWidth;
    main.classList.add("page-enter");
    const timer = window.setTimeout(() => main.classList.remove("page-enter"), 700);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return null;
}
