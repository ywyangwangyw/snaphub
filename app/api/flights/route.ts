import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { parseSession } from "@/lib/admin";
import { recordFlightSearch, searchActor, takeFlightSearch } from "@/lib/flight-searches";
import { parseFareQuery, searchFares } from "@/lib/flights";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const live = q.get("live") === "1";
  try {
    const token = (await cookies()).get("snaphub_admin")?.value;
    const session = parseSession(token, process.env.SESSION_SECRET || "");
    const username = session ? searchActor(session.role, session.username) : null;
    const query = parseFareQuery({
      origin: q.get("origin"),
      destination: q.get("destination"),
      adults: q.get("adults"),
      children: q.get("children"),
      target: q.get("target"),
      airline: q.get("airline"),
    });
    if (live && username && session?.role === "user") {
      const taken = await takeFlightSearch({ username, ...query });
      if (taken === "quota") {
        return NextResponse.json({ error: "search_quota" }, { status: 403 });
      }
    }
    const snapshot = await searchFares({ ...query, live });
    if (live && username && session?.role !== "user") {
      await recordFlightSearch({
        username,
        origin: snapshot.origin,
        destination: snapshot.destination,
        adults: snapshot.adults,
        children: snapshot.children,
        target: snapshot.target,
      });
    }
    return NextResponse.json(snapshot);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Fare search failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
