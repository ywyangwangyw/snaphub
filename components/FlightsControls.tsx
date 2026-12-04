"use client";

import { flightsCopy, type FlightsLang } from "@/lib/flights-copy";

export function FlightsControls({
  theme,
  lang,
  onToggleTheme,
  onLang,
}: {
  theme: "dark" | "light";
  lang: FlightsLang;
  onToggleTheme: () => void;
  onLang: (next: FlightsLang) => void;
}) {
  const copy = flightsCopy(lang);
  return (
    <div className="flex items-center gap-2">
      <div className="fl-lang" role="group" aria-label={lang === "zh" ? "语言" : "Language"}>
        <button type="button" aria-pressed={lang === "zh"} data-testid="flights-lang-zh" onClick={() => onLang("zh")}>
          中文
        </button>
        <button type="button" aria-pressed={lang === "en"} data-testid="flights-lang-en" onClick={() => onLang("en")}>
          EN
        </button>
      </div>
      <button type="button" className="fl-theme" data-testid="flights-theme" onClick={onToggleTheme}>
        {theme === "dark" ? copy.light : copy.dark}
      </button>
    </div>
  );
}
