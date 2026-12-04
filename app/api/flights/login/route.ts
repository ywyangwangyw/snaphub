import { NextRequest, NextResponse } from "next/server";

import { adminCookieOptions, ADMIN_COOKIE, makeUserToken } from "@/lib/admin";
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
    if (found.status === "pending") {
      return NextResponse.json({ error: "An admin still needs to approve this account." }, { status: 403 });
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
