import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME, COOKIE_MAX_AGE } from "@/lib/auth";

const PUBLIC_PATHS = ["/denied", "/api/", "/_next/", "/favicon.ico"];
function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname.startsWith(p));
}

export function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  if (isPublicPath(pathname)) return NextResponse.next();
  const previewPassword = process.env.PREVIEW_PASSWORD;
  if (!previewPassword) return NextResponse.next();
  const queryPassword = searchParams.get("password");
  if (queryPassword === previewPassword) {
    const cleanUrl = request.nextUrl.clone();
    cleanUrl.searchParams.delete("password");
    const response = NextResponse.redirect(cleanUrl);
    response.cookies.set(COOKIE_NAME, previewPassword, {
      httpOnly: true, secure: process.env.NODE_ENV === "production",
      sameSite: "lax", maxAge: COOKIE_MAX_AGE, path: "/",
    });
    return response;
  }
  const cookieValue = request.cookies.get(COOKIE_NAME)?.value;
  if (cookieValue === previewPassword) return NextResponse.next();
  return NextResponse.redirect(new URL("/denied", request.url));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
