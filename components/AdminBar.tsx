"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { RegistrationNotice } from "@/components/RegistrationNotice";
import { useSnapAppearance } from "@/components/useSnapAppearance";
import type { SnapTheme } from "@/lib/appearance";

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
  appearanceFallback = "light",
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
  };
  locale?: "en" | "zh";
  appearanceFallback?: SnapTheme;
}) {
  const pathname = usePathname();
  const [loggingOut, setLoggingOut] = useState(false);
  const { theme, toggle } = useSnapAppearance(appearanceFallback);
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
          : "snap-bar fixed inset-x-0 top-0 z-50 border-b backdrop-blur-xl"
      }
    >
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
        <div className="flex items-center gap-4">
          <Link href="/" className="text-sm transition">
            {labels?.home ?? "← Home"}
          </Link>
          <span className={flights ? "text-[var(--fl-dim)]" : "opacity-40"}>|</span>
          <nav className="flex items-center gap-1">
            {tools.map((tool) => {
              const active = tool.href === "/flights" ? pathname === "/flights" || pathname.startsWith("/flights/") : pathname === tool.href;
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
                        ? "snap-active"
                        : ""
                  }`}
                >
                  {toolLabel[tool.href]}
                </Link>
              );
            })}
          </nav>
          {title && !flights ? (
            <span className="snap-title hidden text-sm font-semibold sm:inline">{title}</span>
          ) : null}
        </div>
        <div className="flex items-center gap-4">
          {role === "admin" ? <RegistrationNotice language={locale} /> : null}
          {extra}
          {flights ? null : (
            <button type="button" className="snap-signout rounded-full px-3 py-1 text-xs font-medium" data-testid="snap-theme" onClick={toggle}>
              {theme === "dark" ? "Light" : "Dark"}
            </button>
          )}
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className={
              flights
                ? "fl-signout rounded-full px-4 py-1.5 text-xs font-medium transition disabled:opacity-50"
                : "snap-signout rounded-full px-4 py-1.5 text-xs font-medium transition disabled:opacity-50"
            }
          >
            {loggingOut ? (labels?.signingOut ?? "Signing out...") : (labels?.signOut ?? "Sign Out")}
          </button>
        </div>
      </div>
    </header>
  );
}
