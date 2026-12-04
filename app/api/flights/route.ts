import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { parseSession } from "@/lib/admin";
import { recordFlightSearch, searchActor } from "@/lib/flight-searches";
import { searchFares } from "@/lib/flights";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const live = q.get("live") === "1";
  try {
    const snapshot = await searchFares({
      origin: q.get("origin"),
      destination: q.get("destination"),
      adults: q.get("adults"),
      children: q.get("children"),
      target: q.get("target"),
      live,
    });
    if (live) {
      const token = (await cookies()).get("snaphub_admin")?.value;
      const session = parseSession(token, process.env.SESSION_SECRET || "");
      const username = session ? searchActor(session.role, session.username) : null;
      if (username) {
        await recordFlightSearch({
          username,
          origin: snapshot.origin,
          destination: snapshot.destination,
          adults: snapshot.adults,
          children: snapshot.children,
          target: snapshot.target,
        });
      }
    }
    return NextResponse.json(snapshot);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Fare search failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
