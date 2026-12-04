import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { parseSession } from "@/lib/admin";
import { listFlightUsers, quotaInput, setSearchQuota } from "@/lib/flight-users";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const token = (await cookies()).get("snaphub_admin")?.value;
  if (parseSession(token, process.env.SESSION_SECRET || "")?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const users = await listFlightUsers();
    return NextResponse.json({ users });
  } catch {
    return NextResponse.json({ error: "Could not load users." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const token = (await cookies()).get("snaphub_admin")?.value;
  if (parseSession(token, process.env.SESSION_SECRET || "")?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: { username?: unknown; quota?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const username = typeof body.username === "string" ? body.username : "";
  const quota = quotaInput(body.quota);
  if (!username || quota === "invalid") {
    return NextResponse.json({ error: "Enter a whole number, or leave the quota empty for unlimited." }, { status: 400 });
  }
  const saved = await setSearchQuota(username, quota);
  if (!saved) return NextResponse.json({ error: "That account was not found." }, { status: 404 });
  return NextResponse.json({ username, quota });
}
