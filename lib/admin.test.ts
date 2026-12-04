import assert from "node:assert/strict";
import { test } from "node:test";

import { makeAdminToken, makePendingToken, makeUserToken, parseSession } from "./admin";

const secret = "test-secret";

test("signed tokens round-trip to the right role", () => {
  assert.equal(parseSession(makeAdminToken(secret), secret)?.role, "admin");
  assert.deepEqual(parseSession(makePendingToken("ada", secret), secret), { role: "pending", username: "ada" });
  assert.deepEqual(parseSession(makeUserToken("ada", secret), secret), { role: "user", username: "ada" });
});

test("a changed signature or payload does not sign in", () => {
  const token = makePendingToken("ada", secret);
  const dot = token.lastIndexOf(".");
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  assert.equal(parseSession(`${payload}.${sig.slice(0, -1)}0`, secret), null);
  assert.equal(parseSession(`pending:ada:1.${sig}`, secret), null);
  assert.equal(parseSession(token, "other-secret"), null);
});
