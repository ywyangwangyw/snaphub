import assert from "node:assert/strict";
import { test } from "node:test";

import { fareFreshness } from "./amex-link";
import { pickRemintedOffer, remintSpec } from "./flight-sync";

const review =
  "https://www.travel.americanexpress.com/en-us/book/flights/review?adults=1&cabinClass=BUSINESS&children=1&childrenAges=16&departureDate=2026-12-13&originValue=IAH&destinationValue=PKX&bookToken=old-token&offerId=offer-1";

test("a checkout link is live for an hour and stale after that", () => {
  const now = Date.parse("2026-12-04T12:00:00Z");
  assert.equal(fareFreshness("2026-12-04T11:30:00Z", now), "live");
  assert.equal(fareFreshness("2026-12-04T10:00:00Z", now), "stale");
  assert.equal(fareFreshness("not-a-time", now), "stale");
});

test("sync reads one itinerary and keeps its new checkout link", () => {
  const spec = remintSpec({ reviewUrl: review, airline: "United", totalFare: 8400 });
  assert.ok(spec);
  assert.equal(spec.origin, "IAH");
  assert.equal(spec.destination, "PKX");
  assert.equal(spec.departDate, "2026-12-13");
  assert.equal(spec.childrenAges, "16");
  const url = pickRemintedOffer(
    [
      {
        origin: "IAH",
        destination: "PKX",
        departs: "2026-12-13T09:00",
        airline: "Delta Air Lines",
        totalFare: 9000,
        amexUrl: "https://www.travel.americanexpress.com/en-us/book/flights/review?bookToken=delta",
      },
      {
        origin: "IAH",
        destination: "PKX",
        departs: "2026-12-13T11:00",
        airline: "United",
        totalFare: 8500,
        amexUrl: "https://www.travel.americanexpress.com/en-us/book/flights/review?bookToken=united",
      },
    ],
    spec,
  );
  assert.equal(url?.includes("bookToken=united"), true);
});
