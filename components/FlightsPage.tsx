"use client";

import { useEffect, useState, type ReactNode } from "react";

import { AdminBar } from "@/components/AdminBar";
import { FlightsControls } from "@/components/FlightsControls";
import { FlightsSectionNav } from "@/components/FlightsSectionNav";
import { FLIGHTS_LANG_EVENT, FLIGHTS_LANG_KEY, rememberFlightsLang } from "@/components/flights-lang";
import { useSnapAppearance } from "@/components/useSnapAppearance";
import { DEFAULT_FLIGHTS_LANG, DEFAULT_FLIGHTS_THEME, flightsCopy, type FlightsLang } from "@/lib/flights-copy";
import "@/app/flights/flights.css";

export function FlightsPage({
  role,
  title,
  lede,
  section = true,
  children,
}: {
  role: "admin" | "user";
  title: string;
  lede?: ReactNode;
  section?: boolean;
  children: ReactNode;
}) {
  const { theme, toggle } = useSnapAppearance(DEFAULT_FLIGHTS_THEME);
  const [lang, setLang] = useState<FlightsLang>(DEFAULT_FLIGHTS_LANG);
  const copy = flightsCopy(lang);

  useEffect(() => {
    const saved = window.localStorage.getItem(FLIGHTS_LANG_KEY);
    if (saved === "zh" || saved === "en") setLang(saved);
    function onLang(event: Event) {
      const detail = (event as CustomEvent<FlightsLang>).detail;
      if (detail === "zh" || detail === "en") setLang(detail);
    }
    window.addEventListener(FLIGHTS_LANG_EVENT, onLang);
    return () => window.removeEventListener(FLIGHTS_LANG_EVENT, onLang);
  }, []);

  function chooseLang(next: FlightsLang) {
    setLang(next);
    rememberFlightsLang(next);
  }

  return (
    <div className="flights-app" data-flights-theme={theme} lang={lang === "zh" ? "zh-CN" : "en"}>
      <div className="flights-glow" />
      <AdminBar
        title={title}
        role={role}
        tone="flights"
        locale={lang}
        labels={{
          home: copy.home,
          flights: copy.flights,
          farm: copy.farm,
          stock: copy.stock,
          signOut: copy.signOut,
          signingOut: copy.signingOut,
        }}
        extra={<FlightsControls theme={theme} lang={lang} onToggleTheme={toggle} onLang={chooseLang} />}
      />
      <div className="pt-14">
        {section && role === "admin" ? <FlightsSectionNav /> : null}
        <div className="flights-main">
          <h1 className="fl-page-title">{title}</h1>
          {lede ? <p className="fl-lede">{lede}</p> : null}
          {children}
        </div>
      </div>
    </div>
  );
}
