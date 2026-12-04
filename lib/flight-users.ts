import { timingSafeEqual } from "crypto";
import { readFileSync } from "fs";
import { neon } from "@neondatabase/serverless";
import { homedir } from "os";
import { join } from "path";

const USERNAME = /^[A-Za-z0-9._@+-]{1,64}$/;

export function registrationInput(username: string, password: string): "ok" | "invalid" {
  const name = username.trim();
  if (!USERNAME.test(name) || password.length < 8) return "invalid";
  return "ok";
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

function ensureUserTable(): Promise<void> {
  if (!ready) {
    ready = faresSql()
      .query(`
        CREATE TABLE IF NOT EXISTS "user" (
          id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          username text NOT NULL,
          password text NOT NULL,
          created_at timestamptz NOT NULL DEFAULT now()
        )
      `)
      .then(() =>
        faresSql().query(`
          CREATE UNIQUE INDEX IF NOT EXISTS user_username_lower ON "user" (lower(username))
        `),
      )
      .then(() =>
        faresSql().query(`
          ALTER TABLE "user" ADD COLUMN IF NOT EXISTS approved boolean NOT NULL DEFAULT true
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

function samePassword(stored: string, given: string): boolean {
  const a = Buffer.from(stored);
  const b = Buffer.from(given);
  if (a.length === 0 || a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export type FlightLogin =
  | { status: "ok"; username: string }
  | { status: "pending"; username: string }
  | { status: "invalid" };

export type PendingUser = { username: string; createdAt: string };

export type FlightAccount = { username: string; createdAt: string; approved: boolean };

/** Check a username and password against the fare database "user" table. */
export async function findFlightUser(username: string, password: string): Promise<FlightLogin> {
  const name = username.trim();
  if (!USERNAME.test(name) || !password) return { status: "invalid" };
  await ensureUserTable();
  const rows = (await faresSql().query(
    `SELECT username, password, approved FROM "user" WHERE lower(username) = lower($1) LIMIT 1`,
    [name],
  )) as Array<{ username?: unknown; password?: unknown; approved?: unknown }>;
  const row = rows[0];
  const storedName = typeof row?.username === "string" ? row.username : "";
  const storedPassword = typeof row?.password === "string" ? row.password : "";
  if (!storedName || !samePassword(storedPassword, password)) return { status: "invalid" };
  const approved = row?.approved;
  if (approved === false || approved === "f" || approved === 0) return { status: "pending", username: storedName };
  return { status: "ok", username: storedName };
}

export async function registerFlightUser(username: string, password: string): Promise<"ok" | "taken" | "invalid"> {
  const name = username.trim();
  if (registrationInput(name, password) === "invalid") return "invalid";
  await ensureUserTable();
  try {
    await faresSql().query(
      `INSERT INTO "user" (username, password, approved) VALUES ($1, $2, false)`,
      [name, password],
    );
    return "ok";
  } catch (err) {
    const code = typeof err === "object" && err && "code" in err ? String((err as { code?: unknown }).code) : "";
    const message = err instanceof Error ? err.message : "";
    if (code === "23505" || /duplicate|unique/i.test(message)) return "taken";
    throw err;
  }
}

function approvedFlag(value: unknown): boolean {
  return !(value === false || value === "f" || value === 0 || value === "false");
}

export async function listFlightUsers(): Promise<FlightAccount[]> {
  await ensureUserTable();
  const rows = (await faresSql().query(`
    SELECT username,
           to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at,
           approved
    FROM "user"
    ORDER BY approved ASC, created_at DESC
  `)) as Array<{ username?: unknown; created_at?: unknown; approved?: unknown }>;
  return rows
    .map((row) => ({
      username: typeof row.username === "string" ? row.username : "",
      createdAt: typeof row.created_at === "string" ? row.created_at : "",
      approved: approvedFlag(row.approved),
    }))
    .filter((row) => row.username);
}

export async function listPendingUsers(): Promise<PendingUser[]> {
  await ensureUserTable();
  const rows = (await faresSql().query(`
    SELECT username,
           to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at
    FROM "user"
    WHERE approved = false
    ORDER BY created_at
  `)) as Array<{ username?: unknown; created_at?: unknown }>;
  return rows
    .map((row) => ({
      username: typeof row.username === "string" ? row.username : "",
      createdAt: typeof row.created_at === "string" ? row.created_at : "",
    }))
    .filter((row) => row.username);
}

export async function decideRegistration(username: string, approve: boolean): Promise<boolean> {
  const name = username.trim();
  if (!USERNAME.test(name)) return false;
  await ensureUserTable();
  const rows = (await faresSql().query(
    approve
      ? `UPDATE "user" SET approved = true WHERE lower(username) = lower($1) AND approved = false RETURNING username`
      : `DELETE FROM "user" WHERE lower(username) = lower($1) AND approved = false RETURNING username`,
    [name],
  )) as Array<{ username?: unknown }>;
  return rows.length > 0;
}
