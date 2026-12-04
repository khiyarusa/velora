import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AZIN | آذین",
    short_name: "آذین",
    description: "مراقبت پوست و زیبایی آذین؛ ساده، روشن و روزانه.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFCFA",
    theme_color: "#C52E66",
    lang: "fa-IR",
    dir: "rtl",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
