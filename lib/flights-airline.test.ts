import assert from "node:assert/strict";
import { test } from "node:test";

import { fareAirline, parseFareQuery } from "./flights";

test("the fare list accepts United, Delta, or both", () => {
  assert.equal(fareAirline("ua"), "UA");
  assert.equal(fareAirline("United"), "UA");
  assert.equal(fareAirline("dl"), "DL");
  assert.equal(fareAirline("Delta"), "DL");
  assert.equal(fareAirline("AA"), "");
  assert.equal(fareAirline(""), "");
  assert.equal(parseFareQuery({ airline: "UA", adults: "2", children: "1" }).airline, "UA");
  assert.equal(parseFareQuery({ adults: "1", children: "0" }).airline, "");
});
