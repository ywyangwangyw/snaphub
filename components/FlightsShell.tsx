"use client";

import { useEffect, useState } from "react";

import { AdminBar } from "@/components/AdminBar";
import { FlightsDesk } from "@/components/FlightsDesk";
import "@/app/flights/flights.css";

const THEME_KEY = "snapAppearance";

export function FlightsShell({ role }: { role: "admin" | "user" }) {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") setTheme(saved);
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

  return (
    <div className="flights-app" data-flights-theme={theme}>
      <div className="flights-glow" />
      <AdminBar
        title="Flights"
        role={role}
        tone="flights"
        extra={
          <button type="button" className="fl-theme" data-testid="flights-theme" onClick={toggleTheme}>
            {theme === "dark" ? "Light" : "Dark"}
          </button>
        }
      />
      <div className="pt-14">
        <FlightsDesk />
      </div>
    </div>
  );
}
