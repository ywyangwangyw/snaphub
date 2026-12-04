"use client";

import { useEffect, useState } from "react";

import { AdminBar } from "@/components/AdminBar";
import { FlightsDesk } from "@/components/FlightsDesk";
import { FlightsSectionNav } from "@/components/FlightsSectionNav";
import { DEFAULT_FLIGHTS_LANG, DEFAULT_FLIGHTS_THEME, flightsCopy, type FlightsLang } from "@/lib/flights-copy";
import "@/app/flights/flights.css";

const THEME_KEY = "snapAppearance";
const LANG_KEY = "flightsLanguage";

export function FlightsShell({ role }: { role: "admin" | "user" }) {
  const [theme, setTheme] = useState<"dark" | "light">(DEFAULT_FLIGHTS_THEME);
  const [lang, setLang] = useState<FlightsLang>(DEFAULT_FLIGHTS_LANG);
  const copy = flightsCopy(lang);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem(THEME_KEY);
    if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
    const savedLang = window.localStorage.getItem(LANG_KEY);
    if (savedLang === "zh" || savedLang === "en") setLang(savedLang);
  }, []);

  useEffect(() => {
    const previous = document.body.style.background;
    document.body.style.background = theme === "light" ? "#f6f4f0" : "#0b0c10";
    return () => {
      document.body.style.background = previous;
    };
  }, [theme]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    window.localStorage.setItem(THEME_KEY, next);
  }

  function chooseLang(next: FlightsLang) {
    setLang(next);
    window.localStorage.setItem(LANG_KEY, next);
  }

  return (
    <div className="flights-app" data-flights-theme={theme} lang={lang === "zh" ? "zh-CN" : "en"}>
      <div className="flights-glow" />
      <AdminBar
        title="Flights"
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
        extra={
          <div className="flex items-center gap-2">
            <div className="fl-lang" role="group" aria-label={lang === "zh" ? "语言" : "Language"}>
              <button type="button" aria-pressed={lang === "zh"} data-testid="flights-lang-zh" onClick={() => chooseLang("zh")}>
                中文
              </button>
              <button type="button" aria-pressed={lang === "en"} data-testid="flights-lang-en" onClick={() => chooseLang("en")}>
                EN
              </button>
            </div>
            <button type="button" className="fl-theme" data-testid="flights-theme" onClick={toggleTheme}>
              {theme === "dark" ? copy.light : copy.dark}
            </button>
          </div>
        }
      />
      <div className="pt-14">
        {role === "admin" ? <FlightsSectionNav /> : null}
        <FlightsDesk lang={lang} role={role} />
      </div>
    </div>
  );
}
