import assert from "node:assert/strict";
import { test } from "node:test";

import { homeForRole, sessionFromPayload } from "./session-payload";

const NOW = 1_800_000_000;

test("reads an admin payload", () => {
  assert.deepEqual(sessionFromPayload(`admin:${NOW + 60}`, NOW), { role: "admin", username: "" });
});

test("reads a pending payload separately from an approved user", () => {
  assert.deepEqual(sessionFromPayload(`pending:ada:${NOW + 60}`, NOW), { role: "pending", username: "ada" });
  assert.deepEqual(sessionFromPayload(`user:ada:${NOW + 60}`, NOW), { role: "user", username: "ada" });
});

test("rejects an expired or malformed payload", () => {
  assert.equal(sessionFromPayload(`pending:ada:${NOW - 1}`, NOW), null);
  assert.equal(sessionFromPayload(`pending:${NOW + 60}`, NOW), null);
  assert.equal(sessionFromPayload("nope", NOW), null);
});

test("sends a pending account home to the waiting page", () => {
  assert.equal(homeForRole("pending"), "/flights/pending");
  assert.equal(homeForRole("user"), "/flights");
  assert.equal(homeForRole("admin"), "/flights");
});
