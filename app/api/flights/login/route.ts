import { NextRequest, NextResponse } from "next/server";

import { adminCookieOptions, ADMIN_COOKIE, makePendingToken, makeUserToken } from "@/lib/admin";
import { authLog } from "@/lib/flight-auth-log";
import { findFlightUser } from "@/lib/flight-users";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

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
  if (!username || !password) {
    return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
  }

  try {
    const found = await findFlightUser(username, password);
    authLog("login", { username, result: found.status });
    if (found.status === "pending") {
      const res = NextResponse.json({ ok: true, role: "pending" });
      res.cookies.set(ADMIN_COOKIE, makePendingToken(found.username, secret), adminCookieOptions(req.nextUrl.hostname));
      return res;
    }
    if (found.status !== "ok") {
      return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
    }
    const res = NextResponse.json({ ok: true, role: "user" });
    res.cookies.set(ADMIN_COOKIE, makeUserToken(found.username, secret), adminCookieOptions(req.nextUrl.hostname));
    return res;
  } catch {
    return NextResponse.json({ error: "Sign-in is unavailable right now." }, { status: 500 });
  }
}
