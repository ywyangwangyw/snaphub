/** How many saved fares a non-admin account can see. */
export const USER_MATCH_LIMIT = 3;

/**
 * How long a stored review link is still treated as open.
 * Amex does not put an expiry on the token. Holds opened about 90 minutes
 * later were already dead, so anything older than this starts a new search.
 */
export const BOOKING_HOLD_MS = 20 * 60 * 1000;

export function holdExpired(observedAt: string, now = Date.now()): boolean {
  const seen = Date.parse(observedAt);
  if (Number.isNaN(seen)) return true;
  return now - seen >= BOOKING_HOLD_MS;
}

export function faresForRole<T>(matches: readonly T[], role: "admin" | "user"): T[] {
  if (role === "admin") return [...matches];
  return matches.slice(0, USER_MATCH_LIMIT);
}

/**
 * The stored review link carries a bookToken from the collector's Amex session.
 * That token dies within a short booking window, and a later visit shows
 * "booking window has expired". A search for the same route, date, cabin, and
 * party does not need it.
 */
export function amexSearchUrl(reviewUrl: string): string {
  let url: URL;
  try {
    url = new URL(reviewUrl);
  } catch {
    return reviewUrl;
  }
  url.pathname = url.pathname.replace("/book/flights/review", "/book/flights/search-results");
  url.searchParams.delete("bookToken");
  url.searchParams.delete("offerId");
  return url.toString();
}

/** Open the held itinerary while the booking window is still live, otherwise a fresh search. */
export function reviewHref(reviewUrl: string, observedAt: string, now = Date.now()): string {
  return holdExpired(observedAt, now) ? amexSearchUrl(reviewUrl) : reviewUrl;
}
