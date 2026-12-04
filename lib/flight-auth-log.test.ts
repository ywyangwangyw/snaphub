import assert from "node:assert/strict";
import { test } from "node:test";

import { authLog } from "./flight-auth-log";

test("auth logs name the event and leave the password out", () => {
  const lines: string[] = [];
  const original = console.info;
  console.info = (line?: unknown) => {
    lines.push(String(line));
  };
  try {
    authLog("login", { username: "ada", result: "pending" });
  } finally {
    console.info = original;
  }
  const parsed = JSON.parse(lines[0]) as Record<string, unknown>;
  assert.equal(parsed.scope, "flights-auth");
  assert.equal(parsed.event, "login");
  assert.equal(parsed.username, "ada");
  assert.equal(parsed.result, "pending");
  assert.equal(typeof parsed.at, "string");
  assert.equal(Object.hasOwn(parsed, "password"), false);
});
