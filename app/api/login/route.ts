import { NextResponse } from "next/server";
import { safeEqual, STUDIO_COOKIE, studioPassword, studioToken } from "@/lib/server/studioAuth";

export async function POST(request: Request) {
  const password = studioPassword();
  if (!password) {
    return NextResponse.json({ error: "No studio password is set yet. Add STUDIO_PASSWORD to the .env.local file, then restart the site." }, { status: 503 });
  }
  const body = (await request.json().catch(() => ({}))) as { password?: unknown };
  const given = typeof body.password === "string" ? body.password : "";
  // A short pause makes guessing passwords slow.
  await new Promise((r) => setTimeout(r, 400));
  if (!safeEqual(studioToken(given), studioToken(password))) {
    return NextResponse.json({ error: "That password isn’t right." }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(STUDIO_COOKIE, studioToken(password), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
