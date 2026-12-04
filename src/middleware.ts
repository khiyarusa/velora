import { NextResponse, type NextRequest } from "next/server";
import { getAdminBasePath } from "@/lib/admin-path";

const NOT_FOUND_HEADERS = {
  "content-type": "text/plain; charset=utf-8",
  "cache-control": "no-store",
  "x-robots-tag": "noindex, nofollow",
};

function notFound() {
  return new NextResponse("Not Found", { status: 404, headers: NOT_FOUND_HEADERS });
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Internal admin route is never public. The private path is the only entry.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return notFound();
  }

  // Retired admin API surface.
  if (pathname === "/api/admin" || pathname.startsWith("/api/admin/")) {
    return notFound();
  }

  const base = getAdminBasePath();
  if (base !== "/admin" && (pathname === base || pathname.startsWith(`${base}/`))) {
    const rest = pathname.slice(base.length);
    const url = request.nextUrl.clone();
    url.pathname = rest ? `/admin${rest}` : "/admin";
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
