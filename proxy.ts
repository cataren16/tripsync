import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

export async function proxy(req: NextRequest) {
  const token = req.cookies.get("token")?.value;
  const pathname = req.nextUrl.pathname;

  const isAuthPage =
    pathname === "/login" || pathname === "/register";

  const isProtectedRoute =
    pathname.startsWith("/trips");

  let isValidToken = false;

  if (token) {
    try {
      const secret = new TextEncoder().encode(process.env.JWT_SECRET);
      await jwtVerify(token, secret);
      isValidToken = true;
    } catch (error) {
      isValidToken = false;
    }
  }

  if (isProtectedRoute && !isValidToken) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  if (isAuthPage && isValidToken) {
    return NextResponse.redirect(new URL("/trips", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/trips/:path*", "/login", "/register"],
};