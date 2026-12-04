import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { parseSession } from "@/lib/admin";
import { authLog } from "@/lib/flight-auth-log";
import { decideRegistration, listPendingUsers } from "@/lib/flight-users";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function requireAdmin() {
  const token = (await cookies()).get("snaphub_admin")?.value;
  return parseSession(token, process.env.SESSION_SECRET || "")?.role === "admin";
}

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const users = await listPendingUsers();
    return NextResponse.json({ users });
  } catch {
    return NextResponse.json({ error: "Could not load registrations." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: { username?: unknown; action?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const username = typeof body.username === "string" ? body.username : "";
  const approve = body.action === "approve";
  if (body.action !== "approve" && body.action !== "decline") {
    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  }
  try {
    const ok = await decideRegistration(username, approve);
    authLog(approve ? "approve" : "decline", { username, ok });
    if (!ok) return NextResponse.json({ error: "That registration is no longer waiting." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not update that registration." }, { status: 500 });
  }
}
