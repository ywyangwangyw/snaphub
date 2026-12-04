import { NextRequest, NextResponse } from "next/server";

async function verifyToken(token: string, secret: string): Promise<boolean> {
  if (!token || !token.includes(".")) return false;
  const [payload, sig] = token.split(".");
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
    if (sig !== expected) return false;
    const parts = payload.split(":");
    const expires = Number(parts[1]);
    if (!Number.isFinite(expires)) return false;
    return Date.now() / 1000 < expires;
  } catch {
    return false;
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
  const onFlightsHost = host === FLIGHTS_HOST;
  const effectivePath = onFlightsHost && pathname === "/" ? "/flights" : pathname;

  if (!isAdminPage(effectivePath) && !isAdminApi(effectivePath)) {
    return NextResponse.next();
  }

  const token = req.cookies.get("snaphub_admin")?.value;
  const secret = process.env.SESSION_SECRET;
  const ok = Boolean(secret && token && (await verifyToken(token, secret)));

  if (!ok) {
    if (isAdminApi(effectivePath)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = new URL("/mobile/login", req.url);
    loginUrl.searchParams.set(
      "from",
      onFlightsHost ? `https://${FLIGHTS_HOST}${pathname}${req.nextUrl.search}` : effectivePath,
    );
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
    "/api/flights",
    "/api/flights/:path*",
    "/",
  ],
};
