/**
 * Next.js 16 "proxy" (formerly middleware): runs before a page renders.
 * Sends signed-out visitors to /login for private pages, and signed-in students
 * away from /login and /register. This only checks that a session cookie exists;
 * the API still verifies the token on every request.
 */
import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "ms_session";
const PRIVATE_PREFIXES = ["/dashboard", "/check-ins", "/mood", "/coping", "/settings", "/feedback"];
const AUTH_PAGES = ["/login", "/register"];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);

  if (!hasSession && PRIVATE_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  if (hasSession && AUTH_PAGES.includes(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/check-ins/:path*", "/mood/:path*", "/coping/:path*", "/settings/:path*", "/feedback/:path*", "/login", "/register"],
};
