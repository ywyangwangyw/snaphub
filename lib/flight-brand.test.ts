import assert from "node:assert/strict";
import { test } from "node:test";

import { airlineCode, airlineLogo, flagEmoji } from "./flight-brand";

test("airline marks match the Mac app logos", () => {
  assert.equal(airlineCode("United Airlines"), "UA");
  assert.equal(airlineCode("Delta Air Lines"), "DL");
  assert.equal(airlineLogo("UA"), "/airlines/UA.png");
  assert.equal(airlineLogo("DL"), "/airlines/DL.png");
  assert.equal(airlineLogo("B6"), null);
});

test("country flags use the same regional indicators as the Mac app", () => {
  assert.equal(flagEmoji("US"), "🇺🇸");
  assert.equal(flagEmoji("hk"), "🇭🇰");
  assert.equal(flagEmoji("JP"), "🇯🇵");
});
