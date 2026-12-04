import assert from "node:assert/strict";
import { test } from "node:test";

import { amexSearchUrl, faresForRole, USER_MATCH_LIMIT } from "./amex-link";

test("a review link opens a fresh search without the booking token", () => {
  const review =
    "https://www.travel.americanexpress.com/en-us/book/flights/review?adults=1&children=1&childrenAges=16&departureDate=2026-12-13&originValue=HND&destinationValue=EWR&cabinClass=BUSINESS&type=ONE_WAY&bookToken=dead-token&offerId=offer-1";
  const search = new URL(amexSearchUrl(review));
  assert.equal(search.pathname, "/en-us/book/flights/search-results");
  assert.equal(search.searchParams.has("bookToken"), false);
  assert.equal(search.searchParams.has("offerId"), false);
  assert.equal(search.searchParams.get("originValue"), "HND");
  assert.equal(search.searchParams.get("destinationValue"), "EWR");
  assert.equal(search.searchParams.get("departureDate"), "2026-12-13");
  assert.equal(search.searchParams.get("cabinClass"), "BUSINESS");
  assert.equal(search.searchParams.get("childrenAges"), "16");
});

test("a normal account sees three fares and an admin sees the rest", () => {
  const rows = ["a", "b", "c", "d", "e"];
  assert.deepEqual(faresForRole(rows, "user"), ["a", "b", "c"]);
  assert.equal(USER_MATCH_LIMIT, 3);
  assert.deepEqual(faresForRole(rows, "admin"), rows);
  assert.deepEqual(faresForRole(["a", "b"], "user"), ["a", "b"]);
});
