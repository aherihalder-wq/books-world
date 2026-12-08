import { NextResponse, type NextRequest } from "next/server";
import { isStudioToken, STUDIO_COOKIE } from "@/lib/server/studioAuth";

/** Keeps the creator studio private: without the studio cookie you're sent to the password page. */
export function proxy(request: NextRequest) {
  if (isStudioToken(request.cookies.get(STUDIO_COOKIE)?.value)) return NextResponse.next();
  const login = new URL("/login", request.url);
  login.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/studio", "/studio/:path*"],
};
