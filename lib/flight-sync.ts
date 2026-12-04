export type RemintSpec = {
  origin: string;
  destination: string;
  departDate: string;
  cabin: string;
  adults: number;
  children: number;
  childrenAges: string;
  airline: string;
  totalFare: number;
  reviewUrl: string;
};

export type OfferCard = {
  origin?: string;
  destination?: string;
  departs?: string;
  airline?: string;
  totalFare?: number;
  amexUrl?: string;
};

const AIRPORT = /^[A-Z]{3}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export function remintSpec(input: {
  reviewUrl?: unknown;
  airline?: unknown;
  totalFare?: unknown;
}): RemintSpec | null {
  if (typeof input.reviewUrl !== "string" || typeof input.airline !== "string") return null;
  let url: URL;
  try {
    url = new URL(input.reviewUrl);
  } catch {
    return null;
  }
  const origin = (url.searchParams.get("originValue") || "").toUpperCase();
  const destination = (url.searchParams.get("destinationValue") || "").toUpperCase();
  const departDate = url.searchParams.get("departureDate") || "";
  const cabin = (url.searchParams.get("cabinClass") || "BUSINESS").toUpperCase();
  const adults = Math.max(1, Math.min(9, Number(url.searchParams.get("adults") || 1)));
  const children = Math.max(0, Math.min(8, Number(url.searchParams.get("children") || 0)));
  const childrenAges = url.searchParams.get("childrenAges") || (children > 0 ? "16" : "");
  const totalFare = typeof input.totalFare === "number" ? input.totalFare : Number(input.totalFare);
  if (!AIRPORT.test(origin) || !AIRPORT.test(destination) || !DAY.test(departDate)) return null;
  if (!Number.isFinite(totalFare) || !input.airline.trim()) return null;
  if (!/^(BUSINESS|FIRST|ECONOMY|PREMIUM_ECONOMY)$/.test(cabin)) return null;
  return {
    origin,
    destination,
    departDate,
    cabin,
    adults,
    children,
    childrenAges,
    airline: input.airline.trim(),
    totalFare,
    reviewUrl: input.reviewUrl,
  };
}

/** Pick the offer for this itinerary out of one route-and-date offers response. */
export function pickRemintedOffer(offers: readonly OfferCard[], spec: RemintSpec): string | null {
  const needle = spec.airline.toLowerCase().slice(0, 6);
  const ranked = offers
    .filter((offer) => {
      return (
        offer.origin === spec.origin &&
        offer.destination === spec.destination &&
        typeof offer.departs === "string" &&
        offer.departs.startsWith(spec.departDate) &&
        typeof offer.amexUrl === "string" &&
        offer.amexUrl.includes("/book/flights/review") &&
        offer.amexUrl.includes("bookToken=")
      );
    })
    .sort((a, b) => {
      const airline = (offer: OfferCard) => ((offer.airline || "").toLowerCase().includes(needle) ? 0 : 1);
      const price = (offer: OfferCard) => Math.abs((offer.totalFare ?? 0) - spec.totalFare);
      return airline(a) - airline(b) || price(a) - price(b);
    });
  return ranked[0]?.amexUrl ?? null;
}
