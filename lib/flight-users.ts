import { timingSafeEqual } from "crypto";
import { readFileSync } from "fs";
import { neon } from "@neondatabase/serverless";
import { homedir } from "os";
import { join } from "path";

const USERNAME = /^[A-Za-z0-9._@+-]{1,64}$/;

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

/** Check a username and password against the fare database "user" table. */
export async function findFlightUser(username: string, password: string): Promise<string | null> {
  const name = username.trim();
  if (!USERNAME.test(name) || !password) return null;
  await ensureUserTable();
  const rows = (await faresSql().query(
    `SELECT username, password FROM "user" WHERE lower(username) = lower($1) LIMIT 1`,
    [name],
  )) as Array<{ username?: unknown; password?: unknown }>;
  const row = rows[0];
  const storedName = typeof row?.username === "string" ? row.username : "";
  const storedPassword = typeof row?.password === "string" ? row.password : "";
  if (!storedName || !samePassword(storedPassword, password)) return null;
  return storedName;
}
