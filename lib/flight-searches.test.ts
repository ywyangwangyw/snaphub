import assert from "node:assert/strict";
import { test } from "node:test";

import { searchActor, searchAllowed, searchFilter } from "./flight-searches";

test("a null quota does not limit searches and a cap stops at the count", () => {
  assert.equal(searchAllowed(4, null), true);
  assert.equal(searchAllowed(0, 1), true);
  assert.equal(searchAllowed(1, 1), false);
  assert.equal(searchAllowed(3, 0), false);
});

test("searches are stored under the account, and an admin search is stored as admin", () => {
  assert.equal(searchActor("user", "acct-test"), "acct-test");
  assert.equal(searchActor("admin", ""), "admin");
  assert.equal(searchActor("pending", "waiting"), null);
  assert.equal(searchActor("user", "bad name"), null);
  assert.equal(searchFilter("acct-test"), "acct-test");
  assert.equal(searchFilter("bad name"), null);
  assert.equal(searchFilter(null), null);
});
