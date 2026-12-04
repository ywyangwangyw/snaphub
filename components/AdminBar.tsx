"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { RegistrationNotice } from "@/components/RegistrationNotice";

const TOOLS = [
  { href: "/mobile", label: "Farm" },
  { href: "/stock", label: "Stock" },
  { href: "/flights", label: "Flights" },
] as const;

export function AdminBar({
  title,
  extra,
  role = "admin",
  tone = "default",
  labels,
  locale = "en",
}: {
  title: string;
  extra?: ReactNode;
  role?: "admin" | "user";
  tone?: "default" | "flights";
  labels?: {
    home: string;
    flights: string;
    farm: string;
    stock: string;
    signOut: string;
    signingOut: string;
    users?: string;
    searches?: string;
  };
  locale?: "en" | "zh";
}) {
  const pathname = usePathname();
  const [loggingOut, setLoggingOut] = useState(false);
  const tools = role === "user" ? TOOLS.filter((tool) => tool.href === "/flights") : TOOLS;
  const toolLabel = {
    "/mobile": labels?.farm ?? "Farm",
    "/stock": labels?.stock ?? "Stock",
    "/flights": labels?.flights ?? "Flights",
  } as const;
  const flights = tone === "flights";

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/mobile/logout", { method: "POST" });
      window.location.href = role === "user" ? "/flights/login" : "/admin";
    } catch {
      setLoggingOut(false);
    }
  }

  return (
    <header
      className={
        flights
          ? "fl-bar fixed inset-x-0 top-0 z-50 backdrop-blur-xl"
          : "fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-black/80 backdrop-blur-xl"
      }
    >
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
        <div className="flex items-center gap-4">
          <Link href="/" className={flights ? "text-sm transition" : "text-sm text-white/40 transition hover:text-white/70"}>
            {labels?.home ?? "← Home"}
          </Link>
          <span className={flights ? "text-[var(--fl-dim)]" : "text-white/20"}>|</span>
          <nav className="flex items-center gap-1">
            {tools.map((tool) => {
              const active = pathname === tool.href;
              return (
                <Link
                  key={tool.href}
                  href={tool.href}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    flights
                      ? active
                        ? "fl-bar-active"
                        : ""
                      : active
                        ? "bg-white/10 text-white"
                        : "text-white/50 hover:text-white"
                  }`}
                >
                  {toolLabel[tool.href]}
                </Link>
              );
            })}
          </nav>
          {role === "admin" && pathname.startsWith("/flights") ? (
            <nav className="flex items-center gap-1">
              <Link
                href="/flights/users"
                data-testid="flights-users"
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  flights
                    ? pathname.startsWith("/flights/users")
                      ? "fl-bar-active"
                      : ""
                    : pathname.startsWith("/flights/users")
                      ? "bg-white/10 text-white"
                      : "text-white/50 hover:text-white"
                }`}
              >
                {labels?.users ?? "Users"}
              </Link>
              <Link
                href="/flights/searches"
                data-testid="flights-searches"
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  flights
                    ? pathname.startsWith("/flights/searches")
                      ? "fl-bar-active"
                      : ""
                    : pathname.startsWith("/flights/searches")
                      ? "bg-white/10 text-white"
                      : "text-white/50 hover:text-white"
                }`}
              >
                {labels?.searches ?? "Searches"}
              </Link>
            </nav>
          ) : null}
          {title && !flights ? (
            <span className="hidden text-sm font-semibold text-white sm:inline">{title}</span>
          ) : null}
        </div>
        <div className="flex items-center gap-4">
          {role === "admin" ? <RegistrationNotice language={locale} /> : null}
          {extra}
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className={
              flights
                ? "fl-signout rounded-full px-4 py-1.5 text-xs font-medium transition disabled:opacity-50"
                : "rounded-full border border-white/10 px-4 py-1.5 text-xs font-medium text-white/70 transition hover:border-white/20 hover:text-white disabled:opacity-50"
            }
          >
            {loggingOut ? (labels?.signingOut ?? "Signing out...") : (labels?.signOut ?? "Sign Out")}
          </button>
        </div>
      </div>
    </header>
  );
}
