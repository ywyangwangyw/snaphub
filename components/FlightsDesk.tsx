"use client";

import { useEffect, useState, type FormEvent } from "react";

import { FLIGHT_AIRPORTS, flightAirportInfo } from "@/lib/flight-airports";
import { airlineCode, airlineLogo, flagEmoji } from "@/lib/flight-brand";
import type { FareMatch, FareSearch } from "@/lib/flight-types";

const DEFAULTS = {
  origin: "",
  destination: "",
  adults: "1",
  children: "1",
  target: "8500",
};

function money(amount: number): string {
  const whole = Math.abs(amount) >= 1000;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(amount);
}

function signed(amount: number): string {
  return `${amount >= 0 ? "+" : "−"}${money(Math.abs(amount))}`;
}

function when(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(date);
}

function stops(row: FareMatch): string {
  if (row.stops <= 0) return "Nonstop";
  const via = row.stopAirports ? ` · ${row.stopAirports}` : "";
  return `${row.stops} stop${row.stops === 1 ? "" : "s"}${via}`;
}

function shortDay(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return iso;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function duration(minutes: number | null): string {
  if (!minutes || minutes <= 0) return "—";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest > 0 ? `${hours}h ${rest}m` : `${hours}h`;
}

export function FlightsDesk() {
  const [origin, setOrigin] = useState(DEFAULTS.origin);
  const [destination, setDestination] = useState(DEFAULTS.destination);
  const [adults, setAdults] = useState(DEFAULTS.adults);
  const [children, setChildren] = useState(DEFAULTS.children);
  const [target, setTarget] = useState(DEFAULTS.target);
  const [data, setData] = useState<FareSearch | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);

  async function load(live: boolean) {
    const params = new URLSearchParams({
      origin,
      destination,
      adults,
      children,
      target,
    });
    if (live) params.set("live", "1");
    const res = await fetch(`/api/flights?${params.toString()}`, { cache: "no-store" });
    const body = (await res.json()) as FareSearch & { error?: string };
    if (!res.ok) throw new Error(body.error || "Fare search failed.");
    return body;
  }

  useEffect(() => {
    let cancelled = false;
    load(false)
      .then((body) => {
        if (!cancelled) setData(body);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Fare search failed.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // The first paint reads the saved library. Search is the only path that can start a live query.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!data?.requestId || !data.liveStarted) return;
    let cancelled = false;
    const timer = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/flights/live?id=${encodeURIComponent(data.requestId!)}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const live = (await res.json()) as { finished?: boolean };
        if (!live.finished || cancelled) return;
        window.clearInterval(timer);
        const fresh = await load(false);
        if (!cancelled) {
          setData({
            ...fresh,
            note: fresh.matched
              ? `Live search finished. ${fresh.note}`
              : `Live search finished. Still no saved fare within $100 of ${money(fresh.target)}.`,
            liveStarted: false,
            requestId: null,
          });
        }
      } catch {
        /* The next tick retries. */
      }
    }, 4000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.requestId, data?.liveStarted]);

  async function onSearch(event: FormEvent) {
    event.preventDefault();
    setSearching(true);
    setError("");
    try {
      setData(await load(true));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fare search failed.");
    } finally {
      setSearching(false);
    }
  }

  const best = data?.matches[0];
  const adultCount = Number(adults) || 1;
  const minorCount = Number(children) || 0;
  const partyLine = `${adultCount} adult${adultCount === 1 ? "" : "s"}${
    minorCount > 0 ? ` · ${minorCount} minor${minorCount === 1 ? "" : "s"}` : ""
  }`;

  return (
    <div className="flights-main">
      <header>
        <div className="fl-kicker">
          <h1 data-testid="flights-search" className="fl-title">
            Corporate Flights
          </h1>
          <span className="fl-logos" aria-hidden="true">
            <AirlineMark code="UA" />
            <AirlineMark code="DL" />
          </span>
          <span className="fl-chip fl-chip-blue">AMEX TRAVEL</span>
        </div>
        <p className="fl-sub">
          United and Delta one-way fares already saved.
          {data ? ` ${data.fares.toLocaleString("en-US")} fares · last seen ${when(data.lastSeen)}.` : ""}
        </p>
      </header>

      <section className="fl-kpis" aria-label="Fare summary">
        <Kpi
          label="CLOSEST FARE"
          value={best ? money(best.totalFare) : "—"}
          sub={
            best
              ? `${best.airline} · ${best.cabin || "fare"} · ${best.origin}→${best.destination} · ${shortDay(best.departDate)}`
              : "Reading saved fares"
          }
          accent="var(--fl-green)"
        />
        <Kpi
          label="TARGET"
          value={money(Number(target) || 0)}
          sub={`${partyLine} · ${data?.inBand ?? 0} in ±$100`}
          accent="var(--fl-amber)"
        />
        <Kpi
          label="FARES COLLECTED"
          value={data ? data.fares.toLocaleString("en-US") : "—"}
          sub={data ? `Singapore · ${data.searches} searches · last seen ${when(data.lastSeen)}` : "Reading the library"}
          accent="var(--fl-blue)"
        />
      </section>

      <div className="fl-workspace">
        <section className="fl-panel fl-list" aria-label="Closest matches">
          <div className="fl-list-head">
            <span className="fl-rail-label">CLOSEST MATCHES</span>
            {data && (
              <span className={`fl-chip ${data.liveStarted ? "fl-chip-blue" : data.matched ? "fl-chip-green" : "fl-chip-amber"}`}>
                {data.liveStarted ? "LIVE AMEX" : data.matched ? "SINGAPORE" : "NO FRESH MATCH"}
              </span>
            )}
          </div>
          {loading && <p className="fl-empty">Reading saved fares…</p>}
          {!loading && data && data.matches.length === 0 && (
            <p className="fl-empty">No United or Delta review fares for this route.</p>
          )}
          <div className="fl-rows">
            {data?.matches.map((row, index) => (
              <FareRow key={`${row.reviewUrl}-${row.totalFare}-${row.departTime}`} row={row} best={index === 0} />
            ))}
          </div>
        </section>

        <form onSubmit={onSearch} className="fl-panel fl-rail">
          <div className="fl-rail-label">SAVED FARES</div>
          <div className="fl-pair">
            <AirportField label="FROM" value={origin} onChange={setOrigin} />
            <span className="fl-plane" aria-hidden="true">→</span>
            <AirportField label="TO" value={destination} onChange={setDestination} />
          </div>
          <div className="fl-steps">
            <Stepper label="ADULTS" value={adults} onChange={setAdults} min={1} max={9} />
            <Stepper label="MINORS" value={children} onChange={setChildren} min={0} max={8} />
          </div>
          <label className="fl-target">
            <span className="fl-step-label">TARGET</span>
            <b>$</b>
            <input
              inputMode="decimal"
              aria-label="Target"
              value={target}
              onChange={(event) => setTarget(event.target.value)}
            />
          </label>
          <button type="submit" data-testid="flights-search-submit" disabled={searching} className="fl-search">
            {searching ? "Searching…" : "Search"}
          </button>
          {error && (
            <p className="fl-note" style={{ color: "var(--fl-coral)" }}>
              {error}
            </p>
          )}
          {data && (
            <p className="fl-note" style={{ color: data.matched ? "var(--fl-green)" : "var(--fl-amber)" }}>
              {data.note}
            </p>
          )}
          <p className="fl-help">
            Search checks saved fares in Singapore first. A fare within $100 of the target finishes the search. If none
            matches, a live Amex search starts on the Mac mini and takes up to about 2 minutes.
          </p>
        </form>
      </div>
    </div>
  );
}

function Kpi({ label, value, sub, accent }: { label: string; value: string; sub: string; accent: string }) {
  return (
    <article className="fl-kpi">
      <div className="fl-kpi-label" style={{ color: accent }}>
        {label}
      </div>
      <div className="fl-kpi-value">{value}</div>
      <div className="fl-kpi-sub">{sub}</div>
    </article>
  );
}

function AirlineMark({ code }: { code: string }) {
  const src = airlineLogo(code);
  if (!src) {
    return (
      <span className="fl-logo fl-logo-fallback" aria-hidden="true">
        {code}
      </span>
    );
  }
  return <img className="fl-logo" src={src} alt="" width={30} height={30} />;
}

function FareRow({ row, best }: { row: FareMatch; best: boolean }) {
  const close = Math.abs(row.diff) <= 100;
  const code = airlineCode(row.airline);
  const from = flightAirportInfo(row.origin);
  const to = flightAirportInfo(row.destination);
  return (
    <article className={best ? "fl-row fl-row-best" : "fl-row"}>
      <AirlineMark code={code} />
      <div className="fl-id">
        <div className="fl-airline">
          <span>{row.airline}</span>
          {row.cabin && <span className="fl-chip fl-chip-blue">{row.cabin.toUpperCase()}</span>}
          {best && <span className="fl-chip fl-chip-green">BEST</span>}
        </div>
        <div className="fl-route">
          <span aria-hidden="true">{flagEmoji(from?.country ?? "US")}</span>
          <b>{row.origin}</b>
          <span className="fl-plane" aria-hidden="true">✈</span>
          <b>{row.destination}</b>
          <span aria-hidden="true">{flagEmoji(to?.country ?? "US")}</span>
        </div>
      </div>
      <div className="fl-when">
        <div className="fl-when-day">{shortDay(row.departDate)}</div>
        <div className="fl-mono">
          {row.flight ? `${row.flight} · ` : ""}
          {row.departTime} → {row.arriveTime}
          {row.arriveNextDay ? " +1" : ""}
        </div>
      </div>
      <div className="fl-meta">
        <div className="fl-mono">{duration(row.durationMinutes)}</div>
        <div className="fl-stops" style={{ color: row.stops === 0 ? "var(--fl-green)" : "var(--fl-dim)" }}>
          {stops(row)}
        </div>
      </div>
      <div className="fl-price">
        <div className="fl-price-amt" style={{ color: best ? "var(--fl-green)" : "var(--fl-ink)" }}>
          {money(row.totalFare)}
        </div>
        <div className="fl-price-diff" style={{ color: close ? "var(--fl-green)" : "var(--fl-amber)" }}>
          {signed(row.diff)}
        </div>
      </div>
      <a className="fl-review" href={row.reviewUrl} target="_blank" rel="noreferrer">
        Review
      </a>
    </article>
  );
}

function AirportField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="fl-field">
      <span>{label}</span>
      <select aria-label={label === "FROM" ? "From" : "To"} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Any</option>
        {FLIGHT_AIRPORTS.map((airport) => (
          <option key={airport.code} value={airport.code}>
            {flagEmoji(airport.country)} {airport.code} · {airport.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function Stepper({
  label,
  value,
  onChange,
  min,
  max,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min: number;
  max: number;
}) {
  const current = Number(value) || min;
  return (
    <div className="fl-step">
      <button
        type="button"
        aria-label={`Fewer ${label.toLowerCase()}`}
        disabled={current <= min}
        onClick={() => onChange(String(current - 1))}
      >
        −
      </button>
      <span className="fl-step-mid">
        <strong>{current}</strong>
        <span className="fl-step-label">{label}</span>
      </span>
      <button
        type="button"
        aria-label={`More ${label.toLowerCase()}`}
        disabled={current >= max}
        onClick={() => onChange(String(current + 1))}
      >
        +
      </button>
    </div>
  );
}
