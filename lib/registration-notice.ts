/** Browser event so the admin pill refreshes after an approve or decline. */
export const REGISTRATIONS_CHANGED = "flights-registrations-changed";

export function registrationNoticeLabel(usernames: readonly string[]): string | null {
  if (usernames.length === 0) return null;
  if (usernames.length === 1) return `${usernames[0]} is waiting for approval`;
  return `${usernames.length} registrations are waiting for approval`;
}

export function notifyRegistrationsChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(REGISTRATIONS_CHANGED));
}
