import { createHmac } from "crypto";

import { sessionFromPayload, type Session, type SessionRole } from "@/lib/session-payload";

export type { Session, SessionRole };

export const ADMIN_COOKIE = "snaphub_admin";
export const ADMIN_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

const APEX = "snaphubglobal.com";

export function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

function token(payload: string, secret: string): string {
  return `${payload}.${sign(payload, secret)}`;
}

export function makeAdminToken(secret: string): string {
  const expires = Math.floor(Date.now() / 1000) + ADMIN_MAX_AGE_SECONDS;
  return token(`admin:${expires}`, secret);
}

export function makeUserToken(username: string, secret: string): string {
  const expires = Math.floor(Date.now() / 1000) + ADMIN_MAX_AGE_SECONDS;
  return token(`user:${username}:${expires}`, secret);
}

export function makePendingToken(username: string, secret: string): string {
  const expires = Math.floor(Date.now() / 1000) + ADMIN_MAX_AGE_SECONDS;
  return token(`pending:${username}:${expires}`, secret);
}

export function parseSession(tokenValue: string | undefined, secret: string): Session | null {
  if (!tokenValue || !tokenValue.includes(".")) return null;
  const dot = tokenValue.lastIndexOf(".");
  const payload = tokenValue.slice(0, dot);
  const sig = tokenValue.slice(dot + 1);
  if (sign(payload, secret) !== sig) return null;
  return sessionFromPayload(payload);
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

