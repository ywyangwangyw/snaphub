import assert from "node:assert/strict";
import { test } from "node:test";

import { searchActor, searchFilter } from "./flight-searches";

test("searches are stored under the account, and an admin search is stored as admin", () => {
  assert.equal(searchActor("user", "acct-test"), "acct-test");
  assert.equal(searchActor("admin", ""), "admin");
  assert.equal(searchActor("pending", "waiting"), null);
  assert.equal(searchActor("user", "bad name"), null);
  assert.equal(searchFilter("acct-test"), "acct-test");
  assert.equal(searchFilter("bad name"), null);
  assert.equal(searchFilter(null), null);
});
