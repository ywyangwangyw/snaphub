import { createHmac } from "crypto";

export const ADMIN_COOKIE = "snaphub_admin";
export const ADMIN_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

const APEX = "snaphubglobal.com";

export function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export type SessionRole = "admin" | "user";

export type Session = {
  role: SessionRole;
  username: string;
};

export function makeAdminToken(secret: string): string {
  const expires = Math.floor(Date.now() / 1000) + ADMIN_MAX_AGE_SECONDS;
  const payload = `admin:${expires}`;
  return `${payload}.${sign(payload, secret)}`;
}

export function makeUserToken(username: string, secret: string): string {
  const expires = Math.floor(Date.now() / 1000) + ADMIN_MAX_AGE_SECONDS;
  const payload = `user:${username}:${expires}`;
  return `${payload}.${sign(payload, secret)}`;
}

export function parseSession(token: string | undefined, secret: string): Session | null {
  if (!token || !token.includes(".")) return null;
  const dot = token.lastIndexOf(".");
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (sign(payload, secret) !== sig) return null;
  const parts = payload.split(":");
  const expires = Number(parts[parts.length - 1]);
  if (!Number.isFinite(expires) || Date.now() / 1000 >= expires) return null;
  if (parts[0] === "admin" && parts.length === 2) return { role: "admin", username: "" };
  if (parts[0] === "user" && parts.length === 3 && parts[1]) return { role: "user", username: parts[1] };
  return null;
}

export function verifyAdminToken(token: string | undefined, secret: string): boolean {
  return parseSession(token, secret)?.role === "admin";
}

/** Cookie Domain so stockwatch.snaphubglobal.com can read the same login. */
export function adminCookieOptions(hostname?: string) {
  const onApex = Boolean(hostname && (hostname === APEX || hostname.endsWith(`.${APEX}`)));
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: ADMIN_MAX_AGE_SECONDS,
    ...(onApex ? { domain: `.${APEX}` } : {}),
  };
}

