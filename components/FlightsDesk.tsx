"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";

import { FLIGHT_AIRPORTS } from "@/lib/flight-airports";
import type { FareMatch, FareSearch } from "@/lib/flight-types";

const DEFAULTS = {
  origin: "",
  destination: "",
  adults: "1",
  children: "1",
  target: "8500",
};

function money(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

function signed(amount: number): string {
  const rounded = Math.round(amount);
  if (rounded === 0) return "on target";
  return `${rounded > 0 ? "+" : "−"}${money(Math.abs(rounded))}`;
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

function party(row: FareMatch): string {
  const adult = `${row.adults}A`;
  return row.children > 0 ? `${adult}${row.children}M` : adult;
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

  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      <div className="mb-6">
        <h1 data-testid="flights-search" className="text-2xl font-semibold tracking-tight text-white">Corporate Flights</h1>
        <p className="mt-1 text-sm text-white/50">
          United and Delta one-way fares already saved. Search checks the library first.
          {data ? ` ${data.fares.toLocaleString("en-US")} fares · last seen ${when(data.lastSeen)}.` : ""}
        </p>
      </div>

      <form onSubmit={onSearch} className="grid gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:grid-cols-6">
        <Field label="From">
          <AirportSelect value={origin} onChange={setOrigin} />
        </Field>
        <Field label="To">
          <AirportSelect value={destination} onChange={setDestination} />
        </Field>
        <Field label="Adults">
          <CountSelect value={adults} onChange={setAdults} min={1} max={9} />
        </Field>
        <Field label="Minors">
          <CountSelect value={children} onChange={setChildren} min={0} max={8} />
        </Field>
        <Field label="Target">
          <input
            inputMode="decimal"
            value={target}
            onChange={(event) => setTarget(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
          />
        </Field>
        <div className="flex items-end">
          <button
            type="submit"
            data-testid="flights-search-submit"
            disabled={searching}
            className="w-full rounded-xl bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-white/90 disabled:opacity-50"
          >
            {searching ? "Searching…" : "Search"}
          </button>
        </div>
      </form>

      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      {data && (
        <p className={`mt-4 text-sm ${data.matched ? "text-emerald-300" : "text-amber-200"}`}>{data.note}</p>
      )}

      <div className="mt-6 overflow-hidden rounded-2xl border border-white/10">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-white/[0.04] text-xs uppercase tracking-wide text-white/40">
            <tr>
              <th className="px-4 py-3 font-medium">Flight</th>
              <th className="px-4 py-3 font-medium">When</th>
              <th className="px-4 py-3 font-medium">Cabin</th>
              <th className="px-4 py-3 font-medium">Party</th>
              <th className="px-4 py-3 text-right font-medium">Total</th>
              <th className="px-4 py-3 text-right font-medium">Vs target</th>
              <th className="px-4 py-3 font-medium" />
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-white/40">
                  Reading saved fares…
                </td>
              </tr>
            )}
            {!loading && data && data.matches.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-white/40">
                  No United or Delta review fares for this route.
                </td>
              </tr>
            )}
            {data?.matches.map((row) => {
              const close = Math.abs(row.diff) <= 100;
              return (
                <tr key={`${row.reviewUrl}-${row.totalFare}`} className="border-t border-white/10">
                  <td className="px-4 py-3">
                    <div className="font-medium text-white">
                      {row.airline}
                      {row.flight ? ` ${row.flight}` : ""}
                    </div>
                    <div className="text-white/45">
                      {row.origin} → {row.destination} · {stops(row)}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-white/70">
                    <div>{row.departDate}</div>
                    <div className="text-white/45">
                      {row.departTime}–{row.arriveTime}
                      {row.arriveNextDay ? " +1" : ""}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-white/70">{row.cabin || "—"}</td>
                  <td className="px-4 py-3 text-white/70">{party(row)}</td>
                  <td className="px-4 py-3 text-right font-medium text-white">{money(row.totalFare)}</td>
                  <td className={`px-4 py-3 text-right ${close ? "text-emerald-300" : "text-white/45"}`}>
                    {signed(row.diff)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <a
                      href={row.reviewUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-400 hover:text-blue-300"
                    >
                      Review
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-white/45">{label}</span>
      {children}
    </label>
  );
}

function AirportSelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
    >
      <option value="">Any</option>
      {FLIGHT_AIRPORTS.map((airport) => (
        <option key={airport.code} value={airport.code}>
          {airport.code} · {airport.label}
        </option>
      ))}
    </select>
  );
}

function CountSelect({
  value,
  onChange,
  min,
  max,
}: {
  value: string;
  onChange: (value: string) => void;
  min: number;
  max: number;
}) {
  const options = [];
  for (let n = min; n <= max; n += 1) options.push(n);
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
    >
      {options.map((n) => (
        <option key={n} value={String(n)}>
          {n}
        </option>
      ))}
    </select>
  );
}
