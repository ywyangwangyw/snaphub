import assert from "node:assert/strict";
import { test } from "node:test";

import { registrationInput } from "./flight-users";

test("registration requires a plain username and a password of 8 characters", () => {
  assert.equal(registrationInput("ada", "long-enough"), "ok");
  assert.equal(registrationInput(" ada ", "long-enough"), "ok");
  assert.equal(registrationInput("ada", "short"), "invalid");
  assert.equal(registrationInput("bad name", "long-enough"), "invalid");
  assert.equal(registrationInput("", "long-enough"), "invalid");
});
