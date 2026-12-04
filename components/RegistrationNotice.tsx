"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type PendingUser = { username: string };

export function RegistrationNotice() {
  const [users, setUsers] = useState<PendingUser[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/flights/registrations", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return;
        const body = (await res.json()) as { users?: PendingUser[] };
        if (!cancelled) setUsers(body.users ?? []);
      })
      .catch(() => {
        /* The search page still works if the notice cannot load. */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (users.length === 0) return null;
  const label =
    users.length === 1
      ? `${users[0].username} is waiting for approval`
      : `${users.length} registrations are waiting for approval`;

  return (
    <Link
      href="/flights/approvals"
      data-testid="registration-notice"
      className="block border-b border-amber-400/30 bg-amber-400/15 px-6 py-2 text-center text-sm font-medium text-amber-100 hover:bg-amber-400/25"
    >
      {label}
    </Link>
  );
}
