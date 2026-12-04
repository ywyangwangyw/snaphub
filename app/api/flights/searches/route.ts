import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { parseSession } from "@/lib/admin";
import { listFlightSearches, searchFilter } from "@/lib/flight-searches";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const token = (await cookies()).get("snaphub_admin")?.value;
  if (parseSession(token, process.env.SESSION_SECRET || "")?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const raw = req.nextUrl.searchParams.get("user");
  if (raw && !searchFilter(raw)) {
    return NextResponse.json({ error: "Unknown user." }, { status: 400 });
  }
  try {
    const log = await listFlightSearches(raw);
    return NextResponse.json(log);
  } catch {
    return NextResponse.json({ error: "Could not load searches." }, { status: 500 });
  }
}
