"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { useSnapAppearance } from "@/components/useSnapAppearance";
import { DEFAULT_FLIGHTS_THEME, flightsCopy } from "@/lib/flights-copy";
import "@/app/flights/flights.css";

export function AuthScreen({
  backHref,
  backLabel,
  children,
  note,
}: {
  backHref?: string;
  backLabel?: string;
  children: ReactNode;
  note?: string;
}) {
  const { theme, toggle } = useSnapAppearance(DEFAULT_FLIGHTS_THEME);
  const copy = flightsCopy("en");
  return (
    <div className="flights-app" data-flights-theme={theme}>
      <button type="button" className="fl-theme fl-theme-corner" data-testid="flights-theme" onClick={toggle}>
        {theme === "dark" ? copy.light : copy.dark}
      </button>
      <div className="fl-auth-page">
        <div className="fl-auth-wrap">
          {backHref && backLabel ? (
            <Link href={backHref} className="fl-auth-back">
              {backLabel}
            </Link>
          ) : null}
          {children}
          {note ? <p className="fl-note">{note}</p> : null}
        </div>
      </div>
    </div>
  );
}
