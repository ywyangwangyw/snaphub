"use client";

import { useState } from "react";

export default function PendingApprovalPage() {
  const [loggingOut, setLoggingOut] = useState(false);

  async function signOut() {
    setLoggingOut(true);
    try {
      await fetch("/api/mobile/logout", { method: "POST" });
      window.location.href = "/flights/login";
    } catch {
      setLoggingOut(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-black px-6">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-zinc-900/50 p-8 text-center">
        <h1 data-testid="pending-approval" className="text-xl font-semibold text-white">
          Waiting for approval
        </h1>
        <p className="mt-3 text-sm text-white/60">
          An admin has to approve this account before the flight search opens.
        </p>
        <button
          type="button"
          onClick={signOut}
          disabled={loggingOut}
          className="mt-6 rounded-full border border-white/15 px-4 py-2 text-sm text-white/70 disabled:opacity-50"
        >
          {loggingOut ? "Signing out..." : "Sign out"}
        </button>
      </div>
    </div>
  );
}
