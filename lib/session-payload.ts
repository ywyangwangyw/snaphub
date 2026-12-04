export type SessionRole = "admin" | "user" | "pending";

export type Session = {
  role: SessionRole;
  username: string;
};

/** Read a signed payload after the signature has already been checked. */
export function sessionFromPayload(payload: string, nowSeconds = Date.now() / 1000): Session | null {
  const parts = payload.split(":");
  const expires = Number(parts[parts.length - 1]);
  if (!Number.isFinite(expires) || nowSeconds >= expires) return null;
  if (parts[0] === "admin" && parts.length === 2) return { role: "admin", username: "" };
  if ((parts[0] === "user" || parts[0] === "pending") && parts.length === 3 && parts[1]) {
    return { role: parts[0], username: parts[1] };
  }
  return null;
}

export function homeForRole(role: SessionRole): string {
  if (role === "pending") return "/flights/pending";
  return "/flights";
}
