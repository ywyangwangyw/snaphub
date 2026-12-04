"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { DEFAULT_FLIGHTS_LANG, flightsCopy, type FlightsLang } from "@/lib/flights-copy";

const LANG_KEY = "flightsLanguage";

/** Flights-only links. Farm and Stock stay on the top bar. */
export function FlightsSectionNav({ variant = "flights" }: { variant?: "flights" | "dark" }) {
  const pathname = usePathname();
  const [lang, setLang] = useState<FlightsLang>(DEFAULT_FLIGHTS_LANG);

  useEffect(() => {
    const saved = window.localStorage.getItem(LANG_KEY);
    if (saved === "zh" || saved === "en") setLang(saved);
  }, []);

  const copy = flightsCopy(lang);
  const items = [
    { href: "/flights", label: copy.flights, testid: "flights-desk", active: pathname === "/flights" },
    { href: "/flights/users", label: copy.users, testid: "flights-users", active: pathname.startsWith("/flights/users") },
    {
      href: "/flights/searches",
      label: copy.searches,
      testid: "flights-searches",
      active: pathname.startsWith("/flights/searches"),
    },
  ];

  return (
    <nav className={variant === "dark" ? "mx-auto flex max-w-7xl gap-2 px-6 pt-6" : "fl-section"} aria-label={copy.flights}>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          data-testid={item.testid}
          className={
            variant === "dark"
              ? `rounded-full px-3 py-1 text-xs font-medium ${item.active ? "bg-white/10 text-white" : "text-white/50 hover:text-white"}`
              : item.active
                ? "is-active"
                : ""
          }
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
