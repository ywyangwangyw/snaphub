/** Asia–US corridor the fare library is built from. */
export const FLIGHT_AIRPORTS = [
  { code: "HKG", label: "Hong Kong" },
  { code: "PVG", label: "Shanghai Pudong" },
  { code: "PEK", label: "Beijing Capital" },
  { code: "PKX", label: "Beijing Daxing" },
  { code: "NRT", label: "Tokyo Narita" },
  { code: "HND", label: "Tokyo Haneda" },
  { code: "KIX", label: "Osaka" },
  { code: "ICN", label: "Seoul" },
  { code: "EWR", label: "Newark" },
  { code: "BOS", label: "Boston" },
  { code: "DFW", label: "Dallas" },
  { code: "IAH", label: "Houston" },
  { code: "SEA", label: "Seattle" },
] as const;

const CODES = new Set<string>(FLIGHT_AIRPORTS.map((a) => a.code));

export function flightAirport(value: unknown): string {
  const code = String(value ?? "").trim().toUpperCase();
  return CODES.has(code) ? code : "";
}
