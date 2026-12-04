import assert from "node:assert/strict";
import { test } from "node:test";

import { gate } from "./flight-access";

test("anonymous visitors can register and sign in, and nowhere else in flights", () => {
  assert.equal(gate(null, "/flights/login").kind, "next");
  assert.equal(gate(null, "/flights/register").kind, "next");
  assert.equal(gate(null, "/api/flights/register").kind, "next");
  assert.deepEqual(gate(null, "/flights"), { kind: "redirect", pathname: "/flights/login" });
  assert.deepEqual(gate(null, "/flights/pending"), { kind: "redirect", pathname: "/flights/login" });
  assert.deepEqual(gate(null, "/stock"), { kind: "redirect", pathname: "/admin" });
  assert.equal(gate(null, "/api/flights").kind, "unauthorized");
});

test("a pending account can only open the waiting page", () => {
  assert.equal(gate("pending", "/flights/pending").kind, "next");
  assert.deepEqual(gate("pending", "/flights"), { kind: "redirect", pathname: "/flights/pending" });
  assert.deepEqual(gate("pending", "/flights/approvals"), { kind: "redirect", pathname: "/flights/pending" });
  assert.deepEqual(gate("pending", "/stock"), { kind: "redirect", pathname: "/flights/pending" });
  assert.deepEqual(gate("pending", "/flights/login"), { kind: "redirect", pathname: "/flights/pending" });
  assert.equal(gate("pending", "/api/flights").kind, "unauthorized");
  assert.equal(gate("pending", "/api/flights/registrations").kind, "unauthorized");
});

test("an approved account can search and cannot manage registrations", () => {
  assert.equal(gate("user", "/flights").kind, "next");
  assert.equal(gate("user", "/api/flights").kind, "next");
  assert.equal(gate("user", "/api/flights/live").kind, "next");
  assert.equal(gate("user", "/api/flights/sync").kind, "next");
  assert.deepEqual(gate("user", "/flights/pending"), { kind: "redirect", pathname: "/flights" });
  assert.deepEqual(gate("user", "/flights/approvals"), { kind: "redirect", pathname: "/flights" });
  assert.deepEqual(gate("user", "/flights/users"), { kind: "redirect", pathname: "/flights" });
  assert.deepEqual(gate("user", "/flights/searches"), { kind: "redirect", pathname: "/flights" });
  assert.equal(gate("user", "/api/flights/registrations").kind, "unauthorized");
  assert.equal(gate("user", "/api/flights/users").kind, "unauthorized");
  assert.equal(gate("user", "/api/flights/searches").kind, "unauthorized");
  assert.deepEqual(gate("user", "/stock"), { kind: "redirect", pathname: "/flights" });
});

test("an admin can open the approval queue", () => {
  assert.equal(gate("admin", "/flights/approvals").kind, "next");
  assert.equal(gate("admin", "/flights/users").kind, "next");
  assert.equal(gate("admin", "/flights/searches").kind, "next");
  assert.equal(gate("admin", "/api/flights/registrations").kind, "next");
  assert.equal(gate("admin", "/api/flights/users").kind, "next");
  assert.equal(gate("admin", "/api/flights/searches").kind, "next");
  assert.equal(gate("admin", "/stock").kind, "next");
  assert.equal(gate("admin", "/mobile").kind, "next");
});
