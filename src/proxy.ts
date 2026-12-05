import { NextResponse, type NextRequest } from "next/server";
import { localeHeader, localePaths } from "./data/locales";

export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set(localeHeader, request.nextUrl.pathname === localePaths.en ? "en" : "fr");
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ["/", "/fr", "/en"] };
