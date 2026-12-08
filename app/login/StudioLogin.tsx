"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";

/** The password page in front of the creator studio. */
export function StudioLogin() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        const next = new URLSearchParams(window.location.search).get("next") ?? "/studio";
        // Only ever continue to a page inside the studio
        window.location.assign(next.startsWith("/studio") ? next : "/studio");
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Something went wrong. Try again.");
    } catch {
      setError("Couldn’t reach the site. Is it still running?");
    }
    setBusy(false);
  };

  return (
    <main className="login">
      <form className="login-card" onSubmit={submit}>
        <span className="login-icon"><Icon name="lock" size={22} /></span>
        <h1>Creator studio</h1>
        <p>This part of the library is private. Enter your studio password to write and edit.</p>
        <input
          className="input"
          type="password"
          autoFocus
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Studio password"
          aria-label="Studio password"
        />
        {error && <p className="login-error" role="alert">{error}</p>}
        <button className="btn btn-primary" type="submit" disabled={busy || !password}>
          {busy ? "Checking…" : "Open my studio"}
        </button>
        <Link href="/" className="login-back">Back to the library</Link>
      </form>
    </main>
  );
}
