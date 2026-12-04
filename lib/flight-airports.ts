/** Asia–US corridor the fare library is built from. */
export const FLIGHT_AIRPORTS = [
  { code: "HKG", label: "Hong Kong", zh: "香港", country: "HK" },
  { code: "PVG", label: "Shanghai Pudong", zh: "上海浦东", country: "CN" },
  { code: "PEK", label: "Beijing Capital", zh: "北京首都", country: "CN" },
  { code: "PKX", label: "Beijing Daxing", zh: "北京大兴", country: "CN" },
  { code: "NRT", label: "Tokyo Narita", zh: "东京成田", country: "JP" },
  { code: "HND", label: "Tokyo Haneda", zh: "东京羽田", country: "JP" },
  { code: "KIX", label: "Osaka", zh: "大阪", country: "JP" },
  { code: "ICN", label: "Seoul", zh: "首尔", country: "KR" },
  { code: "EWR", label: "Newark", zh: "纽瓦克", country: "US" },
  { code: "BOS", label: "Boston", zh: "波士顿", country: "US" },
  { code: "DFW", label: "Dallas", zh: "达拉斯", country: "US" },
  { code: "IAH", label: "Houston", zh: "休斯顿", country: "US" },
  { code: "SEA", label: "Seattle", zh: "西雅图", country: "US" },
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
