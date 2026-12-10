import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { makeSession, SESSION_COOKIE, SESSION_SECONDS } from "@/lib/session";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const password = typeof body?.password === "string" ? body.password : "";

  const expected = process.env.EVENT_PASSWORD;
  const secret = process.env.SESSION_SIGNING_SECRET;
  if (!expected || !secret || secret.length < 32) {
    return NextResponse.json({ error: "Sign-in is not configured." }, { status: 503 });
  }

  if (password !== expected) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await makeSession(secret), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
  return res;
}
