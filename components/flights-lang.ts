import type { FlightsLang } from "@/lib/flights-copy";

export const FLIGHTS_LANG_KEY = "flightsLanguage";
export const FLIGHTS_LANG_EVENT = "flights-language";

export function rememberFlightsLang(next: FlightsLang) {
  window.localStorage.setItem(FLIGHTS_LANG_KEY, next);
  window.dispatchEvent(new CustomEvent(FLIGHTS_LANG_EVENT, { detail: next }));
}
