"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthScreen } from "@/components/AuthScreen";
import { safeAdminFrom } from "@/lib/admin-from";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const fromPath = safeAdminFrom(searchParams.get("from"));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!password) return;
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/mobile/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        if (fromPath.startsWith("http")) window.location.href = fromPath;
        else router.push(fromPath);
      } else {
        setError(data.error || "Login failed");
        setLoading(false);
      }
    } catch {
      setError("Network error — please try again");
      setLoading(false);
    }
  }

  return (
    <div className="fl-auth">
      <div className="fl-mark" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path d="M7 2h10a2 2 0 012 2v16a2 2 0 01-2 2H7a2 2 0 01-2-2V4a2 2 0 012-2z" stroke="white" strokeWidth="1.5" />
          <path d="M11 18h2" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </div>
      <h1>Admin Access</h1>
      <p className="fl-sub">SnapHub Global · Farm, Stockwatch, and Flights</p>
      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="password">Admin Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter admin password"
            autoFocus
          />
        </div>
        {error && <p className="fl-error">{error}</p>}
        <button type="submit" disabled={loading} className="fl-auth-submit">
          {loading ? "Authenticating..." : "Sign In"}
        </button>
      </form>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <AuthScreen backHref="/" backLabel="← Back to snaphubglobal.com" note="Restricted area · Authorized administrators only">
      <Suspense fallback={<div className="fl-auth fl-sub">Loading...</div>}>
        <LoginForm />
      </Suspense>
    </AuthScreen>
  );
}
