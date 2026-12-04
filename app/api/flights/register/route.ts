import { NextRequest, NextResponse } from "next/server";

import { authLog } from "@/lib/flight-auth-log";
import { registerFlightUser } from "@/lib/flight-users";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  let body: { username?: unknown; password?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  try {
    const result = await registerFlightUser(username, password);
    authLog("register", { username, result });
    if (result === "taken") {
      return NextResponse.json({ error: "That username is already registered." }, { status: 409 });
    }
    if (result === "invalid") {
      return NextResponse.json({ error: "Use a username and a password of at least 8 characters." }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Registration is unavailable right now." }, { status: 500 });
  }
}
