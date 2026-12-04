import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { parseSession } from "@/lib/admin";
import { listFlightUsers } from "@/lib/flight-users";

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
