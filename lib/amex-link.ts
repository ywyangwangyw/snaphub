/** How many saved fares a non-admin account can see. */
export const USER_MATCH_LIMIT = 3;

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
