/** How many saved fares a non-admin account can see. */
export const USER_MATCH_LIMIT = 3;

export function faresForRole<T>(matches: readonly T[], role: "admin" | "user"): T[] {
  if (role === "admin") return [...matches];
  return matches.slice(0, USER_MATCH_LIMIT);
}

/** The saved checkout link, including the booking token from the last collection. */
export function reviewHref(reviewUrl: string): string {
  return reviewUrl;
}
