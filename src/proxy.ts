import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, localeHeader, localePaths } from "./data/locales";

export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set(localeHeader, request.nextUrl.pathname === localePaths.fr ? "fr" : defaultLocale);
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ["/", "/fr", "/en"] };
