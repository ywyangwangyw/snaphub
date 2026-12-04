"use client";

import { useEffect, useState } from "react";

import { notifyRegistrationsChanged } from "@/lib/registration-notice";

type PendingUser = { username: string; createdAt: string };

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

export function FlightApprovals({ showEmpty = false }: { showEmpty?: boolean }) {
  const [users, setUsers] = useState<PendingUser[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  async function load() {
    const res = await fetch("/api/flights/registrations", { cache: "no-store" });
    const body = (await res.json()) as { users?: PendingUser[]; error?: string };
    if (!res.ok) throw new Error(body.error || "Could not load registrations.");
    setUsers(body.users ?? []);
    notifyRegistrationsChanged();
  }

  useEffect(() => {
    let cancelled = false;
    load()
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load registrations.");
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

  if (!showEmpty && !error && (!users || users.length === 0)) return null;

  return (
    <section className="fl-panel">
      <h2>Waiting for approval</h2>
      {error && <p className="fl-error">{error}</p>}
      {users === null && !error && <p className="fl-meta">Loading registrations…</p>}
      {users && users.length === 0 && (
        <p className="fl-meta" data-testid="approvals-empty">
          No one is waiting.
        </p>
      )}
      <ul className="fl-accounts">
        {users?.map((user) => (
          <li key={user.username} className="fl-rowline">
            <div>
              <div className="fl-name">{user.username}</div>
              <div className="fl-faint">{when(user.createdAt)}</div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                data-testid={`approve-${user.username}`}
                disabled={busy === user.username}
                onClick={() => decide(user.username, "approve")}
                className="fl-solid"
              >
                Approve
              </button>
              <button type="button" disabled={busy === user.username} onClick={() => decide(user.username, "decline")} className="fl-ghost">
                Decline
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
