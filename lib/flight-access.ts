import { homeForRole, type SessionRole } from "@/lib/session-payload";

export type Gate =
  | { kind: "next" }
  | { kind: "redirect"; pathname: string }
  | { kind: "unauthorized" };

const PUBLIC_PAGES = new Set(["/flights/login", "/flights/register"]);
const PUBLIC_APIS = new Set(["/api/flights/login", "/api/flights/register"]);

function isApi(pathname: string): boolean {
  return pathname.startsWith("/api/");
}

function needsAuth(pathname: string): boolean {
  if (PUBLIC_PAGES.has(pathname) || PUBLIC_APIS.has(pathname)) return false;
  if (pathname === "/mobile" || pathname === "/stock" || pathname === "/flights") return true;
  if (pathname.startsWith("/stock/") || pathname.startsWith("/flights/")) return true;
  if (pathname.startsWith("/mobile/") && !pathname.startsWith("/mobile/login") && !pathname.startsWith("/mobile/api/")) {
    return true;
  }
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

function userMaySearch(pathname: string): boolean {
  return (
    pathname === "/flights" ||
    pathname === "/api/flights" ||
    pathname === "/api/flights/sync" ||
    pathname.startsWith("/api/flights/live")
  );
}

/** Decide whether this session may open the path. Login pages stay public. */
export function gate(role: SessionRole | null, pathname: string): Gate {
  if (PUBLIC_APIS.has(pathname)) return { kind: "next" };
  if (PUBLIC_PAGES.has(pathname)) {
    if (!role) return { kind: "next" };
    return { kind: "redirect", pathname: homeForRole(role) };
  }
  if (!needsAuth(pathname)) return { kind: "next" };
  if (!role) {
    if (isApi(pathname)) return { kind: "unauthorized" };
    const flightsLogin = pathname === "/flights" || pathname.startsWith("/flights/");
    return { kind: "redirect", pathname: flightsLogin ? "/flights/login" : "/admin" };
  }
  if (role === "admin") return { kind: "next" };
  if (role === "pending") {
    if (pathname === "/flights/pending") return { kind: "next" };
    if (isApi(pathname)) return { kind: "unauthorized" };
    return { kind: "redirect", pathname: "/flights/pending" };
  }
  if (userMaySearch(pathname)) return { kind: "next" };
  if (isApi(pathname)) return { kind: "unauthorized" };
  return { kind: "redirect", pathname: "/flights" };
}
