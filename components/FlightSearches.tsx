"use client";

import { useEffect, useState } from "react";

type SearchUserStat = { username: string; count: number };
type SearchRouteStat = { origin: string; destination: string; count: number };
type SearchQuery = {
  id: string;
  username: string;
  origin: string;
  destination: string;
  adults: number;
  children: number;
  target: number;
  createdAt: string;
};
type SearchLog = {
  total: number;
  people: number;
  averageTarget: number;
  users: SearchUserStat[];
  routes: SearchRouteStat[];
  queries: SearchQuery[];
};

function when(iso: string): string {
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

function place(code: string): string {
  return code || "Any";
}

function money(amount: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(amount);
}

export function FlightSearches() {
  const [user, setUser] = useState("");
  const [directory, setDirectory] = useState<SearchUserStat[]>([]);
  const [log, setLog] = useState<SearchLog | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const params = user ? `?user=${encodeURIComponent(user)}` : "";
    fetch(`/api/flights/searches${params}`, { cache: "no-store" })
      .then(async (res) => {
        const body = (await res.json()) as SearchLog & { error?: string };
        if (!res.ok) throw new Error(body.error || "Could not load searches.");
        if (!cancelled) {
          setLog(body);
          setDirectory(body.users);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load searches.");
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const top = log?.routes[0];

  return (
    <section className="mx-auto mt-8 max-w-7xl px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <label className="text-xs text-white/50">
          User
          <select
            aria-label="User"
            data-testid="search-user-filter"
            value={user}
            onChange={(event) => {
              setError("");
              setLog(null);
              setUser(event.target.value);
            }}
            className="mt-1 block rounded-full border border-white/15 bg-black px-3 py-1.5 text-sm text-white"
          >
            <option value="">All users</option>
            {directory.map((row) => (
              <option key={row.username} value={row.username}>
                {row.username} · {row.count}
              </option>
            ))}
          </select>
        </label>
        <p className="text-xs text-white/40">A row is saved when someone presses Search.</p>
      </div>
      {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        <Stat label="Searches" value={log ? String(log.total) : "—"} />
        <Stat label="People" value={log ? String(log.people) : "—"} />
        <Stat label="Average target" value={log ? money(log.averageTarget) : "—"} />
        <Stat label="Top route" value={top ? `${place(top.origin)} → ${place(top.destination)} · ${top.count}` : "—"} />
      </div>
      <div className="mt-4 overflow-hidden rounded-2xl border border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/[0.04] text-xs text-white/40">
            <tr>
              <th className="px-4 py-3 font-medium">When</th>
              <th className="px-4 py-3 font-medium">User</th>
              <th className="px-4 py-3 font-medium">Route</th>
              <th className="px-4 py-3 font-medium">Party</th>
              <th className="px-4 py-3 font-medium">Target</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {log?.queries.map((row) => (
              <tr key={row.id} data-testid={`search-${row.id}`}>
                <td className="px-4 py-3 text-white/70">{when(row.createdAt)}</td>
                <td className="px-4 py-3 text-white">{row.username}</td>
                <td className="px-4 py-3 text-white">
                  {place(row.origin)} → {place(row.destination)}
                </td>
                <td className="px-4 py-3 text-white/70">
                  {row.adults} adult{row.adults === 1 ? "" : "s"}
                  {row.children > 0 ? ` · ${row.children} minor${row.children === 1 ? "" : "s"}` : ""}
                </td>
                <td className="px-4 py-3 text-white">{money(row.target)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {log && log.queries.length === 0 && (
          <p className="px-4 py-6 text-sm text-white/40" data-testid="searches-empty">
            No searches yet.
          </p>
        )}
        {log === null && !error && <p className="px-4 py-6 text-sm text-white/40">Loading searches…</p>}
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
      <div className="text-xs text-white/40">{label}</div>
      <div className="mt-1 text-lg font-semibold text-white">{value}</div>
    </article>
  );
}
