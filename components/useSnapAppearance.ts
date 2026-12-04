"use client";

import { useEffect, useState } from "react";

import {
  APPEARANCE_EVENT,
  APPEARANCE_KEY,
  DARK_CANVAS,
  LIGHT_CANVAS,
  STOCK_THEME_KEY,
  isSnapTheme,
  type SnapTheme,
} from "@/lib/appearance";

export function readAppearance(): SnapTheme | null {
  try {
    const saved = localStorage.getItem(APPEARANCE_KEY) || localStorage.getItem(STOCK_THEME_KEY);
    return isSnapTheme(saved) ? saved : null;
  } catch {
    return null;
  }
}

export function applyAppearance(theme: SnapTheme) {
  const canvas = theme === "light" ? LIGHT_CANVAS : DARK_CANVAS;
  const root = document.documentElement;
  root.dataset.appearance = theme;
  root.dataset.swTheme = theme;
  root.style.background = canvas;
  root.style.colorScheme = theme;
  if (document.body) document.body.style.background = canvas;
}

export function writeAppearance(theme: SnapTheme) {
  localStorage.setItem(APPEARANCE_KEY, theme);
  localStorage.setItem(STOCK_THEME_KEY, theme);
  applyAppearance(theme);
  window.dispatchEvent(new CustomEvent(APPEARANCE_EVENT, { detail: theme }));
}

export function clearAppearancePaint() {
  const root = document.documentElement;
  root.style.background = "";
  root.style.colorScheme = "";
  if (document.body) document.body.style.background = "";
}

/** Shared light/dark choice for Farm, Stock, and Flights. */
export function useSnapAppearance(fallback: SnapTheme) {
  const [theme, setTheme] = useState<SnapTheme>(fallback);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = readAppearance();
    const painted = document.documentElement.dataset.appearance;
    const next = saved ?? (isSnapTheme(painted) ? painted : fallback);
    setTheme(next);
    setReady(true);
    function onAppearance(event: Event) {
      const detail = (event as CustomEvent<SnapTheme>).detail;
      if (isSnapTheme(detail)) setTheme(detail);
    }
    function onStorage(event: StorageEvent) {
      if ((event.key === APPEARANCE_KEY || event.key === STOCK_THEME_KEY) && isSnapTheme(event.newValue)) {
        setTheme(event.newValue);
      }
    }
    window.addEventListener(APPEARANCE_EVENT, onAppearance);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(APPEARANCE_EVENT, onAppearance);
      window.removeEventListener("storage", onStorage);
    };
  }, [fallback]);

  useEffect(() => {
    if (!ready) return;
    applyAppearance(theme);
  }, [ready, theme]);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    writeAppearance(next);
  }

  return { theme, toggle, ready };
}
