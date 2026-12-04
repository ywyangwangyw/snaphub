"use client";

import { useState } from "react";

import { AuthScreen } from "@/components/AuthScreen";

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
    <AuthScreen>
      <div className="fl-auth" style={{ textAlign: "center" }}>
        <h1 data-testid="pending-approval">Waiting for approval</h1>
        <p className="fl-sub">An admin has to approve this account before the flight search opens.</p>
        <button type="button" onClick={signOut} disabled={loggingOut} className="fl-ghost" style={{ marginTop: 24 }}>
          {loggingOut ? "Signing out..." : "Sign out"}
        </button>
      </div>
    </AuthScreen>
  );
}
