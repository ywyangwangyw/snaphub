import assert from "node:assert/strict";
import { randomBytes } from "crypto";
import { readFileSync } from "fs";
import { homedir } from "os";
import { join } from "path";
import { test } from "node:test";
import { neon } from "@neondatabase/serverless";

import { decideRegistration, findFlightUser, listPendingUsers, registerFlightUser } from "./flight-users";

function databaseUrl(): string {
  return (process.env.FARES_DATABASE_URL || readFileSync(join(homedir(), ".config/amex-fares/database-url"), "utf8")).trim();
}

test("a new account stays pending until an admin approves it", async () => {
  const name = `acct-${randomBytes(3).toString("hex")}`;
  const password = `pw-${randomBytes(8).toString("hex")}`;
  const sql = neon(databaseUrl());
  try {
    assert.equal(await registerFlightUser(name, password), "ok");
    assert.equal(await registerFlightUser(name, password), "taken");
    assert.equal((await findFlightUser(name, password)).status, "pending");
    assert.equal((await findFlightUser(name, `${password}x`)).status, "invalid");
    assert.equal((await listPendingUsers()).some((user) => user.username === name), true);

    assert.equal(await decideRegistration(name, true), true);
    assert.equal((await findFlightUser(name, password)).status, "ok");
    assert.equal((await listPendingUsers()).some((user) => user.username === name), false);

    await sql.query(`UPDATE "user" SET approved = false WHERE username = $1`, [name]);
    assert.equal(await decideRegistration(name, false), true);
    assert.equal((await findFlightUser(name, password)).status, "invalid");
  } finally {
    await sql.query(`DELETE FROM "user" WHERE username = $1`, [name]);
  }
});
