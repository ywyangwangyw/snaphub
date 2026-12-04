import { NextRequest, NextResponse } from "next/server";

import { refreshItinerary } from "@/lib/flight-sync-run";
import { remintSpec } from "@/lib/flight-sync";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  let body: { reviewUrl?: unknown; airline?: unknown; totalFare?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const spec = remintSpec(body);
  if (!spec) return NextResponse.json({ error: "Unknown itinerary." }, { status: 400 });
  try {
    const refreshed = await refreshItinerary(spec);
    return NextResponse.json(refreshed);
  } catch (err) {
    const message = err instanceof Error ? err.message : "The Mac mini could not refresh this itinerary.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
