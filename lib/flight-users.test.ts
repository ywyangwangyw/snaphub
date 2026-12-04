import assert from "node:assert/strict";
import { test } from "node:test";

import { quotaInput, registrationInput } from "./flight-users";

test("an empty quota is unlimited and a cap is a whole number", () => {
  assert.equal(quotaInput(null), null);
  assert.equal(quotaInput(""), null);
  assert.equal(quotaInput(0), 0);
  assert.equal(quotaInput("12"), 12);
  assert.equal(quotaInput(1.5), "invalid");
  assert.equal(quotaInput(-1), "invalid");
  assert.equal(quotaInput("many"), "invalid");
});

test("registration requires a plain username and a password of 8 characters", () => {
  assert.equal(registrationInput("ada", "long-enough"), "ok");
  assert.equal(registrationInput(" ada ", "long-enough"), "ok");
  assert.equal(registrationInput("ada", "short"), "invalid");
  assert.equal(registrationInput("bad name", "long-enough"), "invalid");
  assert.equal(registrationInput("", "long-enough"), "invalid");
});
