"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

import { AuthScreen } from "@/components/AuthScreen";
import { safeAdminFrom } from "@/lib/admin-from";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const requested = safeAdminFrom(searchParams.get("from"));
  const dest = requested.startsWith("/flights") || requested.includes("flights.snaphubglobal.com")
    ? requested
    : "/flights";

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!username.trim() || !password) return;
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/flights/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json()) as { ok?: boolean; role?: string; error?: string };
      if (res.ok && data.ok) {
        const next = data.role === "pending" ? "/flights/pending" : dest;
        if (next.startsWith("http")) window.location.href = next;
        else router.push(next);
      } else {
        setError(data.error || "Sign-in failed");
        setLoading(false);
      }
    } catch {
      setError("Network error — please try again");
      setLoading(false);
    }
  }

  return (
    <div className="fl-auth">
      <h1>Corporate Flights</h1>
      <p className="fl-sub">Sign in with your flights username.</p>
      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="username">Username</label>
          <input
            id="username"
            name="username"
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoFocus
          />
        </div>
        <div>
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        {error && <p className="fl-error">{error}</p>}
        <button type="submit" disabled={loading} className="fl-auth-submit">
          {loading ? "Signing in..." : "Sign in"}
        </button>
        <Link href="/flights/register" className="fl-auth-alt">
          Register
        </Link>
      </form>
    </div>
  );
}

export default function FlightsLoginPage() {
  return (
    <AuthScreen backHref="/" backLabel="← Back to snaphubglobal.com">
      <Suspense fallback={<div className="fl-auth fl-sub">Loading...</div>}>
        <LoginForm />
      </Suspense>
    </AuthScreen>
  );
}
