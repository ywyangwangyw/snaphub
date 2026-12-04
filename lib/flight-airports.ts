/** Asia–US corridor the fare library is built from. */
export const FLIGHT_AIRPORTS = [
  { code: "HKG", label: "Hong Kong", country: "HK" },
  { code: "PVG", label: "Shanghai Pudong", country: "CN" },
  { code: "PEK", label: "Beijing Capital", country: "CN" },
  { code: "PKX", label: "Beijing Daxing", country: "CN" },
  { code: "NRT", label: "Tokyo Narita", country: "JP" },
  { code: "HND", label: "Tokyo Haneda", country: "JP" },
  { code: "KIX", label: "Osaka", country: "JP" },
  { code: "ICN", label: "Seoul", country: "KR" },
  { code: "EWR", label: "Newark", country: "US" },
  { code: "BOS", label: "Boston", country: "US" },
  { code: "DFW", label: "Dallas", country: "US" },
  { code: "IAH", label: "Houston", country: "US" },
  { code: "SEA", label: "Seattle", country: "US" },
] as const;

const BY_CODE = new Map(FLIGHT_AIRPORTS.map((airport) => [airport.code, airport]));

export function flightAirportInfo(code: string) {
  return BY_CODE.get(code as (typeof FLIGHT_AIRPORTS)[number]["code"]) ?? null;
}

const CODES = new Set<string>(FLIGHT_AIRPORTS.map((a) => a.code));

export function flightAirport(value: unknown): string {
  const code = String(value ?? "").trim().toUpperCase();
  return CODES.has(code) ? code : "";
}
