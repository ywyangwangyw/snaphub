import { readFileSync } from "fs";
import { neon } from "@neondatabase/serverless";
import { homedir } from "os";
import { join } from "path";

import { authLog } from "@/lib/flight-auth-log";
import type { SessionRole } from "@/lib/session-payload";

const ACTOR = /^[A-Za-z0-9._@+-]{1,64}$/;

export type SearchQuery = {
  id: string;
  username: string;
  origin: string;
  destination: string;
  adults: number;
  children: number;
  target: number;
  createdAt: string;
};

export type SearchUserStat = { username: string; count: number };

export type SearchRouteStat = { origin: string; destination: string; count: number };

export type SearchLog = {
  total: number;
  people: number;
  averageTarget: number;
  users: SearchUserStat[];
  routes: SearchRouteStat[];
  queries: SearchQuery[];
};

/** Who a saved search belongs to. Pending sessions do not search. */
export function searchActor(role: SessionRole, username: string): string | null {
  if (role === "admin") return "admin";
  const name = username.trim();
  if (role === "user" && ACTOR.test(name)) return name;
  return null;
}

export function searchFilter(username: string | null): string | null {
  if (!username) return null;
  const name = username.trim();
  if (!ACTOR.test(name)) return null;
  return name;
}

let sql: ReturnType<typeof neon> | null = null;
let ready: Promise<void> | null = null;

function faresDatabaseUrl(): string {
  const fromEnv = process.env.FARES_DATABASE_URL?.trim();
  if (fromEnv) return fromEnv;
  try {
    const file = readFileSync(join(homedir(), ".config/amex-fares/database-url"), "utf8").trim();
    if (file) return file;
  } catch {
    /* Hosted deploys set FARES_DATABASE_URL. */
  }
  throw new Error("Fare database is not configured.");
}

function faresSql() {
  if (!sql) sql = neon(faresDatabaseUrl());
  return sql;
}

export function ensureFlightSearches(): Promise<void> {
  return ensureSearchTable();
}

function ensureSearchTable(): Promise<void> {
  if (!ready) {
    ready = faresSql()
      .query(`
        CREATE TABLE IF NOT EXISTS user_search (
          id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          username text NOT NULL,
          origin text NOT NULL DEFAULT '',
          destination text NOT NULL DEFAULT '',
          adults integer NOT NULL,
          children integer NOT NULL,
          target numeric NOT NULL,
          created_at timestamptz NOT NULL DEFAULT now()
        )
      `)
      .then(() =>
        faresSql().query(`
          CREATE INDEX IF NOT EXISTS user_search_user_time ON user_search (lower(username), created_at DESC)
        `),
      )
      .then(() =>
        faresSql().query(`
          ALTER TABLE "user" ADD COLUMN IF NOT EXISTS search_quota integer
        `),
      )
      .then(() => undefined)
      .catch((err) => {
        ready = null;
        throw err;
      });
  }
  return ready;
}

function int(value: unknown): number {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** A null quota is unlimited. Otherwise the account can search while used is below the cap. */
export function searchAllowed(used: number, quota: number | null): boolean {
  if (quota === null) return true;
  return used < quota;
}

/**
 * Record one Search click if this account still has quota.
 * Accounts with no quota set are unlimited. Admin searches do not call this.
 */
export async function takeFlightSearch(entry: {
  username: string;
  origin: string;
  destination: string;
  adults: number;
  children: number;
  target: number;
}): Promise<"ok" | "quota"> {
  const username = searchFilter(entry.username);
  if (!username) return "quota";
  await ensureSearchTable();
  const rows = (await faresSql().query(
    `INSERT INTO user_search (username, origin, destination, adults, children, target)
     SELECT $1, $2, $3, $4, $5, $6
     WHERE EXISTS (
       SELECT 1 FROM "user" u
       WHERE lower(u.username) = lower($1)
         AND (u.search_quota IS NULL OR u.search_quota > (
           SELECT count(*) FROM user_search s WHERE lower(s.username) = lower($1)
         ))
     )
     RETURNING id`,
    [username, entry.origin, entry.destination, entry.adults, entry.children, entry.target],
  )) as Array<{ id?: unknown }>;
  return rows.length > 0 ? "ok" : "quota";
}

/** Remember one Search click. A logging failure does not fail the fare search. */
export async function recordFlightSearch(entry: {
  username: string;
  origin: string;
  destination: string;
  adults: number;
  children: number;
  target: number;
}): Promise<void> {
  const username = searchFilter(entry.username);
  if (!username) return;
  try {
    await ensureSearchTable();
    await faresSql().query(
      `INSERT INTO user_search (username, origin, destination, adults, children, target) VALUES ($1, $2, $3, $4, $5, $6)`,
      [username, entry.origin, entry.destination, entry.adults, entry.children, entry.target],
    );
  } catch (err) {
    authLog("search-log-failed", { username, message: err instanceof Error ? err.message : "log failed" });
  }
}

export async function listFlightSearches(username: string | null): Promise<SearchLog> {
  await ensureSearchTable();
  const filter = searchFilter(username);
  const db = faresSql();
  const [totals, users, routes, queries] = await Promise.all([
    db.query(
      `SELECT count(*) AS total,
              count(DISTINCT lower(username)) AS people,
              coalesce(round(avg(target)), 0) AS average_target
       FROM user_search
       WHERE ($1::text IS NULL OR lower(username) = lower($1))`,
      [filter],
    ),
    db.query(
      `SELECT min(username) AS username, count(*) AS count
       FROM user_search
       GROUP BY lower(username)
       ORDER BY count(*) DESC, min(username)`,
    ),
    db.query(
      `SELECT origin, destination, count(*) AS count
       FROM user_search
       WHERE ($1::text IS NULL OR lower(username) = lower($1))
       GROUP BY origin, destination
       ORDER BY count(*) DESC, origin, destination
       LIMIT 8`,
      [filter],
    ),
    db.query(
      `SELECT id::text AS id, username, origin, destination, adults, children, target,
              to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at
       FROM user_search
       WHERE ($1::text IS NULL OR lower(username) = lower($1))
       ORDER BY created_at DESC, id DESC
       LIMIT 200`,
      [filter],
    ),
  ]);
  const totalRow = (totals as Array<Record<string, unknown>>)[0] ?? {};
  return {
    total: int(totalRow.total),
    people: int(totalRow.people),
    averageTarget: int(totalRow.average_target),
    users: (users as Array<Record<string, unknown>>)
      .map((row) => ({ username: text(row.username), count: int(row.count) }))
      .filter((row) => row.username),
    routes: (routes as Array<Record<string, unknown>>).map((row) => ({
      origin: text(row.origin),
      destination: text(row.destination),
      count: int(row.count),
    })),
    queries: (queries as Array<Record<string, unknown>>)
      .map((row) => ({
        id: text(row.id),
        username: text(row.username),
        origin: text(row.origin),
        destination: text(row.destination),
        adults: int(row.adults),
        children: int(row.children),
        target: int(row.target),
        createdAt: text(row.created_at),
      }))
      .filter((row) => row.id && row.username),
  };
}
