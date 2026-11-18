/**
 * Next.js 16 "proxy" (formerly middleware): runs before every page renders.
 *
 * 1. Route protection: signed-out visitors go to /login for private pages, and
 *    signed-in students skip /login and /register. (Only checks that a session
 *    cookie exists; the API verifies the token on every request.)
 * 2. Content-Security-Policy with a fresh nonce per request: only scripts that
 *    Next.js marks with the nonce can run, which blocks injected scripts (XSS).
 *    Nonces require dynamic rendering, enabled in app/layout.tsx.
 */
import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "ms_session";
const PRIVATE_PREFIXES = ["/dashboard", "/check-ins", "/mood", "/coping", "/settings", "/feedback", "/support-plan"];
const AUTH_PAGES = ["/login", "/register"];

function contentSecurityPolicy(nonce: string, https: boolean): string {
  const isDev = process.env.NODE_ENV === "development";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'", // React style attributes need this; scripts stay locked down
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    ...(https ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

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

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const https = request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
  const csp = contentSecurityPolicy(nonce, https);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  // Every page, but not the API (JSON forwarded to Express), static files or the service worker.
  matcher: ["/((?!api/|_next/static|_next/image|icons/|icon.svg|apple-icon.png|manifest.webmanifest|sw.js|offline.html).*)"],
};
