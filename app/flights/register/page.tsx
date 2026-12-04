"use client";

import { useState, type FormEvent, type ReactNode } from "react";

import { AuthScreen } from "@/components/AuthScreen";

export default function FlightsRegisterPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!username.trim() || !password) return;
    if (password !== confirm) {
      setError("Those passwords do not match.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/flights/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        setDone(true);
      } else {
        setError(data.error || "Registration failed");
        setLoading(false);
      }
    } catch {
      setError("Network error — please try again");
      setLoading(false);
    }
  }

  return (
    <AuthScreen backHref="/flights/login" backLabel="← Sign in">
      <div className="fl-auth">
        <h1>Register</h1>
        <p className="fl-sub">An admin approves the account before it can sign in.</p>
        {done ? (
          <p className="fl-good" style={{ marginTop: 24, textAlign: "center" }}>
            Registered. An admin has to approve this account before you can sign in.
          </p>
        ) : (
          <form onSubmit={handleSubmit}>
            <Field label="Username" id="username">
              <input
                id="username"
                name="username"
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                autoFocus
              />
            </Field>
            <Field label="Password" id="password">
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </Field>
            <Field label="Confirm password" id="confirm">
              <input
                id="confirm"
                name="confirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
              />
            </Field>
            {error && <p className="fl-error">{error}</p>}
            <button type="submit" disabled={loading} className="fl-auth-submit">
              {loading ? "Registering..." : "Register"}
            </button>
          </form>
        )}
      </div>
    </AuthScreen>
  );
}

function Field({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      {children}
    </div>
  );
}
