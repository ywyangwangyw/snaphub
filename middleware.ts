import { NextRequest, NextResponse } from "next/server";

type Session = { role: "admin" | "user" };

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
    const parts = payload.split(":");
    const expires = Number(parts[parts.length - 1]);
    if (!Number.isFinite(expires) || Date.now() / 1000 >= expires) return null;
    if (parts[0] === "admin" && parts.length === 2) return { role: "admin" };
    if (parts[0] === "user" && parts.length === 3 && parts[1]) return { role: "user" };
    return null;
  } catch {
    return null;
  }
}

const FLIGHTS_HOST = "flights.snaphubglobal.com";

function isAdminApi(pathname: string) {
  return (
    pathname === "/api/stream" ||
    pathname.startsWith("/api/watches") ||
    pathname.startsWith("/api/img") ||
    pathname.startsWith("/api/history") ||
    pathname.startsWith("/api/snapshots") ||
    pathname === "/api/flights" ||
    pathname.startsWith("/api/flights/")
  );
}

function isAdminPage(pathname: string) {
  return (
    pathname === "/mobile" ||
    pathname === "/stock" ||
    pathname === "/flights" ||
    pathname.startsWith("/stock/") ||
    pathname.startsWith("/flights/") ||
    (pathname.startsWith("/mobile/") &&
      !pathname.startsWith("/mobile/login") &&
      !pathname.startsWith("/mobile/api/"))
  );
}

function isFlightsPath(pathname: string) {
  return pathname === "/flights" || pathname.startsWith("/flights/") || pathname === "/api/flights" || pathname.startsWith("/api/flights/");
}

function isFlightsLogin(pathname: string) {
  return (
    pathname === "/flights/login" ||
    pathname === "/flights/register" ||
    pathname === "/api/flights/login" ||
    pathname === "/api/flights/register"
  );
}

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

  if (!isAdminPage(effectivePath) && !isAdminApi(effectivePath)) {
    return NextResponse.next();
  }

  const token = req.cookies.get("snaphub_admin")?.value;
  const secret = process.env.SESSION_SECRET;
  const session = secret && token ? await readSession(token, secret) : null;

  if (isFlightsLogin(effectivePath)) {
    if (session && (effectivePath === "/flights/login" || effectivePath === "/flights/register")) {
      return NextResponse.redirect(new URL("/flights", req.url));
    }
    return NextResponse.next();
  }

  if (!session) {
    if (isAdminApi(effectivePath)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginPath = isFlightsPath(effectivePath) ? "/flights/login" : "/admin";
    const loginUrl = new URL(loginPath, req.url);
    loginUrl.searchParams.set(
      "from",
      onFlightsHost ? `https://${FLIGHTS_HOST}${pathname}${req.nextUrl.search}` : effectivePath,
    );
    return NextResponse.redirect(loginUrl);
  }

  if (session.role === "user" && !isFlightsPath(effectivePath)) {
    if (isAdminApi(effectivePath)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/flights", req.url));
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
