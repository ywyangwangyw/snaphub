import assert from "node:assert/strict";
import { randomBytes } from "crypto";
import { readFileSync } from "fs";
import { homedir } from "os";
import { join } from "path";
import { test } from "node:test";
import { neon } from "@neondatabase/serverless";

import { listFlightSearches, recordFlightSearch } from "./flight-searches";

function databaseUrl(): string {
  return (process.env.FARES_DATABASE_URL || readFileSync(join(homedir(), ".config/amex-fares/database-url"), "utf8")).trim();
}

test("a search is stored and an admin can filter that account", async () => {
  const name = `log-${randomBytes(3).toString("hex")}`;
  const sql = neon(databaseUrl());
  try {
    await recordFlightSearch({ username: name, origin: "HND", destination: "EWR", adults: 1, children: 1, target: 8500 });
    await recordFlightSearch({ username: name, origin: "HND", destination: "EWR", adults: 1, children: 1, target: 9000 });
    const filtered = await listFlightSearches(name);
    assert.equal(filtered.total, 2);
    assert.equal(filtered.people, 1);
    assert.equal(filtered.averageTarget, 8750);
    assert.equal(filtered.routes[0]?.origin, "HND");
    assert.equal(filtered.routes[0]?.destination, "EWR");
    assert.equal(filtered.queries.length, 2);
    assert.equal(filtered.queries.every((row) => row.username === name), true);
    const all = await listFlightSearches(null);
    assert.equal(all.users.some((row) => row.username === name && row.count === 2), true);
  } finally {
    await sql.query(`DELETE FROM user_search WHERE username = $1`, [name]);
  }
});
