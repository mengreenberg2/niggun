"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Flourish } from "../Flourish";

export function Login({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get("password");
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) return router.refresh();
      setError((await res.json()).error);
    } catch {
      setError("The site couldn’t be reached. Check your connection and try again.");
    }
    setBusy(false);
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-12">
      <div className="w-full max-w-[360px] text-center">
        <h1 className="font-serif text-[36px] leading-tight font-semibold">Edit your listening room</h1>
        <div className="mt-4"><Flourish /></div>
        {configured ? (
          <form onSubmit={submit} className="mt-8 text-left">
            <label htmlFor="password" className="text-sm">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required autoFocus
              className="mt-2 block h-12 w-full rounded-sm border border-gold bg-[#fffdf9] px-3" />
            {error && <p role="alert" className="mt-3 text-sm text-[#8a3324]">{error}</p>}
            <button className="btn btn-solid mt-5 w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
          </form>
        ) : (
          <p className="mt-8 text-[15px] leading-relaxed">
            This site has no admin password yet. Add an environment variable named <b>ADMIN_PASSWORD</b>, then redeploy (or restart, on your own computer).
          </p>
        )}
      </div>
    </main>
  );
}
