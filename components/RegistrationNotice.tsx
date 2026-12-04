"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { REGISTRATIONS_CHANGED, registrationNoticeLabel } from "@/lib/registration-notice";

type PendingUser = { username: string };

export function RegistrationNotice({ language = "en" }: { language?: "en" | "zh" }) {
  const [users, setUsers] = useState<PendingUser[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/flights/registrations", { cache: "no-store" });
        if (!res.ok) return;
        const body = (await res.json()) as { users?: PendingUser[] };
        if (!cancelled) setUsers(body.users ?? []);
      } catch {
        /* The admin bar still works if the notice cannot load. */
      }
    }
    void load();
    const onChange = () => {
      void load();
    };
    window.addEventListener(REGISTRATIONS_CHANGED, onChange);
    return () => {
      cancelled = true;
      window.removeEventListener(REGISTRATIONS_CHANGED, onChange);
    };
  }, []);

  const label = registrationNoticeLabel(
    users.map((user) => user.username),
    language,
  );
  if (!label) return null;

  return (
    <Link
      href="/flights/approvals"
      data-testid="registration-notice"
      className="rounded-full bg-amber-400/20 px-3 py-1 text-xs font-medium text-amber-100 hover:bg-amber-400/30"
    >
      {label}
    </Link>
  );
}
