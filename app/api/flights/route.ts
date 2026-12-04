import { NextRequest, NextResponse } from "next/server";

import { searchFares } from "@/lib/flights";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  try {
    const snapshot = await searchFares({
      origin: q.get("origin"),
      destination: q.get("destination"),
      adults: q.get("adults"),
      children: q.get("children"),
      target: q.get("target"),
      live: q.get("live") === "1",
    });
    return NextResponse.json(snapshot);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Fare search failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
