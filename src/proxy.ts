import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, verifyAccessToken } from "@/lib/access-gate";

function isGateEntry(pathname: string) {
  return (
    pathname === "/access" || pathname === "/access/" || pathname === "/api/access"
  );
}

function wantsDocument(request: NextRequest) {
  if (request.headers.has("next-action") || request.headers.has("rsc"))
    return false;
  return (request.headers.get("accept") ?? "").includes("text/html");
}

/** Shared demo login: every page and API route needs the signed access cookie. */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (isGateEntry(pathname)) return NextResponse.next();
  if (verifyAccessToken(request.cookies.get(ACCESS_COOKIE)?.value))
    return NextResponse.next();

  if (pathname.startsWith("/api/") || !wantsDocument(request))
    return NextResponse.json(
      { error: "Sign in to continue.", code: "unauthorized" },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  // Redirect on the host the browser used: behind `next dev --hostname 0.0.0.0`
  // nextUrl reports 0.0.0.0, and the cookie set later would not come back.
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const url = new URL(request.nextUrl.href);
  if (host) url.host = host;
  url.pathname = "/access";
  url.search = "";
  url.searchParams.set("from", `${pathname}${request.nextUrl.search}`);
  return NextResponse.redirect(url, {
    status: 303,
    headers: { "Cache-Control": "no-store" },
  });
}

export const config = {
  // Next internals and static files (images, fonts, icons) stay outside the gate.
  matcher: ["/((?!_next/|.*\\.[A-Za-z0-9]+$).*)"],
};
