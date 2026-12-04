"use client";

import { useEffect, useState } from "react";

import { notifyRegistrationsChanged } from "@/lib/registration-notice";

type FlightAccount = { username: string; createdAt: string; approved: boolean };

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

export function FlightUsers() {
  const [users, setUsers] = useState<FlightAccount[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  async function load() {
    const res = await fetch("/api/flights/users", { cache: "no-store" });
    const body = (await res.json()) as { users?: FlightAccount[]; error?: string };
    if (!res.ok) throw new Error(body.error || "Could not load users.");
    setUsers(body.users ?? []);
    notifyRegistrationsChanged();
  }

  useEffect(() => {
    let cancelled = false;
    load().catch((err: unknown) => {
      if (!cancelled) setError(err instanceof Error ? err.message : "Could not load users.");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function decide(username: string, action: "approve" | "decline") {
    setBusy(username);
    setError("");
    try {
      const res = await fetch("/api/flights/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, action }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(body.error || "Could not update that registration.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update that registration.");
    } finally {
      setBusy("");
    }
  }

  const waiting = users?.filter((user) => !user.approved).length ?? 0;

  return (
    <section className="mx-auto mt-8 max-w-7xl px-6">
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <h2 className="text-sm font-medium text-white">Accounts</h2>
        <p className="mt-1 text-xs text-white/40">
          {users === null ? "Loading accounts…" : `${users.length} accounts · ${waiting} waiting`}
        </p>
        {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
        {users && users.length === 0 && (
          <p className="mt-3 text-sm text-white/40" data-testid="users-empty">
            No accounts yet.
          </p>
        )}
        <ul className="mt-3 divide-y divide-white/10">
          {users?.map((user) => (
            <li key={user.username} className="flex items-center justify-between gap-4 py-3" data-testid={`user-${user.username}`}>
              <div>
                <div className="text-sm font-medium text-white">{user.username}</div>
                <div className="text-xs text-white/40">{when(user.createdAt)}</div>
              </div>
              {user.approved ? (
                <span className="text-xs font-medium text-emerald-300">Approved</span>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    data-testid={`approve-${user.username}`}
                    disabled={busy === user.username}
                    onClick={() => decide(user.username, "approve")}
                    className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-black disabled:opacity-50"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={busy === user.username}
                    onClick={() => decide(user.username, "decline")}
                    className="rounded-full border border-white/15 px-3 py-1.5 text-xs font-medium text-white/70 disabled:opacity-50"
                  >
                    Decline
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
