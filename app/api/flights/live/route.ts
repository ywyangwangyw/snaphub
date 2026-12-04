import { NextRequest, NextResponse } from "next/server";

import { liveSearchStatus } from "@/lib/flights";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id") ?? "";
  try {
    const live = await liveSearchStatus(id);
    if (!live) return NextResponse.json({ error: "No live search." }, { status: 404 });
    return NextResponse.json(live);
  } catch {
    return NextResponse.json({ error: "Live search status is unavailable." }, { status: 502 });
  }
}
