import assert from "node:assert/strict";
import { test } from "node:test";

import { registrationNoticeLabel } from "./registration-notice";

test("the admin notice names one waiting account and counts the rest", () => {
  assert.equal(registrationNoticeLabel([]), null);
  assert.equal(registrationNoticeLabel(["acct-test"]), "acct-test is waiting for approval");
  assert.equal(registrationNoticeLabel(["ada", "grace"]), "2 registrations are waiting for approval");
});
