"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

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
    <div className="w-full max-w-sm">
      <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-8 backdrop-blur-xl">
        <div className="mb-6 text-center">
          <h1 className="text-xl font-semibold text-white">Corporate Flights</h1>
          <p className="mt-2 text-sm text-white/50">Sign in with your flights username.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="username" className="block text-xs font-medium text-white/60">
              Username
            </label>
            <input
              id="username"
              name="username"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoFocus
              className="mt-2 w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-xs font-medium text-white/60">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-2 w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500"
            />
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-white py-3 text-sm font-medium text-black transition hover:bg-white/90 disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
          <Link
            href="/flights/register"
            className="block w-full rounded-full border border-white/15 py-3 text-center text-sm font-medium text-white/80 transition hover:border-white/30 hover:text-white"
          >
            Register
          </Link>
        </form>
      </div>
    </div>
  );
}

export default function FlightsLoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-black px-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <Link href="/" className="text-sm text-white/40 transition hover:text-white/70">
            ← Back to snaphubglobal.com
          </Link>
        </div>
        <Suspense
          fallback={
            <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-8 text-center text-sm text-white/50">
              Loading...
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
