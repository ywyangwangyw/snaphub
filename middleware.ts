import { NextRequest, NextResponse } from "next/server";

import { gate } from "./lib/flight-access";
import { sessionFromPayload, type Session } from "./lib/session-payload";

async function readSession(token: string, secret: string): Promise<Session | null> {
  if (!token || !token.includes(".")) return null;
  const dot = token.lastIndexOf(".");
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  try {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const expectedBuf = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
    const expected = Array.from(new Uint8Array(expectedBuf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    if (sig !== expected) return null;
    return sessionFromPayload(payload);
  } catch {
    return null;
  }
}

const FLIGHTS_HOST = "flights.snaphubglobal.com";

function requestHost(req: NextRequest) {
  return (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "")
    .split(",")[0]
    .trim()
    .split(":")[0]
    .toLowerCase();
}

export async function middleware(req: NextRequest) {
  const host = requestHost(req);
  const { pathname } = req.nextUrl;
  if (pathname === "/mobile/login" || pathname.startsWith("/mobile/login/")) {
    const url = req.nextUrl.clone();
    url.pathname = "/admin";
    return NextResponse.redirect(url);
  }

  const onFlightsHost = host === FLIGHTS_HOST;
  const effectivePath = onFlightsHost && pathname === "/" ? "/flights" : pathname;

  const token = req.cookies.get("snaphub_admin")?.value;
  const secret = process.env.SESSION_SECRET;
  const session = secret && token ? await readSession(token, secret) : null;
  const decision = gate(session?.role ?? null, effectivePath);

  if (session?.role === "pending" && decision.kind !== "next") {
    console.info(
      JSON.stringify({
        scope: "flights-auth",
        event: "pending-blocked",
        path: effectivePath,
        to: decision.kind === "redirect" ? decision.pathname : "unauthorized",
      }),
    );
  }

  if (decision.kind === "unauthorized") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (decision.kind === "redirect") {
    const loginUrl = new URL(decision.pathname, req.url);
    if (!session) {
      loginUrl.searchParams.set(
        "from",
        onFlightsHost ? `https://${FLIGHTS_HOST}${pathname}${req.nextUrl.search}` : effectivePath,
      );
    }
    return NextResponse.redirect(loginUrl);
  }

  if (onFlightsHost && pathname === "/") {
    const url = req.nextUrl.clone();
    url.pathname = "/flights";
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/mobile",
    "/mobile/:path*",
    "/stock",
    "/stock/:path*",
    "/api/stream",
    "/api/watches",
    "/api/img",
    "/api/history",
    "/api/snapshots",
    "/flights",
    "/flights/:path*",
    "/flights/login",
    "/api/flights",
    "/api/flights/:path*",
    "/",
  ],
};
