const AIRLINES: Array<[string, string]> = [
  ["united", "UA"],
  ["delta", "DL"],
  ["jetblue", "B6"],
  ["american", "AA"],
  ["alaska", "AS"],
  ["southwest", "WN"],
  ["spirit", "NK"],
  ["frontier", "F9"],
  ["hawaiian", "HA"],
  ["air canada", "AC"],
  ["british", "BA"],
  ["lufthansa", "LH"],
  ["air france", "AF"],
  ["virgin", "VS"],
  ["cathay", "CX"],
  ["singapore", "SQ"],
  ["ana", "NH"],
  ["japan", "JL"],
  ["korean", "KE"],
  ["qatar", "QR"],
  ["emirates", "EK"],
  ["multiple", "MX"],
];

/** Same IATA mapping the Mac app uses for the airline mark. */
export function airlineCode(name: string): string {
  const n = name.toLowerCase();
  for (const [needle, code] of AIRLINES) {
    if (n.includes(needle)) return code;
  }
  const letters = name.toUpperCase().replace(/[^A-Z]/g, "");
  return letters.slice(0, 2) || "—";
}

export function airlineLogo(code: string): string | null {
  if (code === "UA" || code === "DL") return `/airlines/${code}.png`;
  return null;
}

/** Regional-indicator flag, same construction as the Mac app. */
export function flagEmoji(country: string): string {
  const base = 127397;
  return [...country.toUpperCase()]
    .map((char) => String.fromCodePoint(base + char.charCodeAt(0)))
    .join("");
}
