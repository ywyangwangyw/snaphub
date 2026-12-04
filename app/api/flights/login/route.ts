import { timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";

import { adminCookieOptions, ADMIN_COOKIE, makeAdminToken, makeUserToken } from "@/lib/admin";
import { findFlightUser } from "@/lib/flight-users";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function sameSecret(stored: string, given: string): boolean {
  const a = Buffer.from(stored);
  const b = Buffer.from(given);
  if (a.length === 0 || a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Server not configured." }, { status: 500 });
  }

  let body: { username?: unknown; password?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!password) {
    return NextResponse.json({ error: "Enter a password." }, { status: 400 });
  }

  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!username && adminPassword && sameSecret(adminPassword, password)) {
    const res = NextResponse.json({ ok: true, role: "admin" });
    res.cookies.set(ADMIN_COOKIE, makeAdminToken(secret), adminCookieOptions(req.nextUrl.hostname));
    return res;
  }

  try {
    const found = username ? await findFlightUser(username, password) : null;
    if (!found) {
      return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
    }
    const res = NextResponse.json({ ok: true, role: "user" });
    res.cookies.set(ADMIN_COOKIE, makeUserToken(found, secret), adminCookieOptions(req.nextUrl.hostname));
    return res;
  } catch {
    return NextResponse.json({ error: "Sign-in is unavailable right now." }, { status: 500 });
  }
}
