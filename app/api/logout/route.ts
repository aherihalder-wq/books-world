import { NextResponse } from "next/server";
import { STUDIO_COOKIE } from "@/lib/server/studioAuth";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(STUDIO_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
