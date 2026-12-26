"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type State = { kind: "idle" | "sending" | "sent" } | { kind: "error"; message: string };

/** Supabase errors in words a person can act on. */
function explain(error: { status?: number; message: string }) {
  if (error.status === 429) return "Too many sign-in emails in a row. Wait a minute, then try again.";
  if (/invalid.*email/i.test(error.message)) return "That email address doesn't look right. Check it and try again.";
  return "We couldn't send the sign-in email. Check your connection and try again.";
}

export function LoginForm({ google }: { google: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });

  const callback = () => `${window.location.origin}/auth/callback?next=/app`;

  const sendLink = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setState({ kind: "sending" });
    try {
      const { error } = await createSupabaseBrowserClient().auth.signInWithOtp({
        email,
        options: { emailRedirectTo: callback() },
      });
      setState(error ? { kind: "error", message: explain(error) } : { kind: "sent" });
    } catch {
      setState({
        kind: "error",
        message: "We couldn't reach the sign-in service. Check your connection and try again.",
      });
    }
  };

  const signInWithGoogle = async () => {
    const { error } = await createSupabaseBrowserClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callback() },
    });
    if (error) setState({ kind: "error", message: "Google sign-in didn't start. Try again, or use your email." });
  };

  if (state.kind === "sent") {
    return (
      <div role="status" className="mt-8 rounded-xl border bg-card p-5">
        <p className="font-semibold">Check your email</p>
        <p className="mt-1 text-small break-words text-slate">
          We sent a sign-in link to {email}. It works once and expires in an hour. Check spam if it isn&apos;t there in
          a minute.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => sendLink()}>
            Send it again
          </Button>
          <Button variant="ghost" onClick={() => setState({ kind: "idle" })}>
            Use a different email
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-8 flex flex-col gap-5">
      <form onSubmit={sendLink} className="flex flex-col gap-3">
        <div>
          <label htmlFor="login-email" className="text-small font-semibold">
            Email
          </label>
          <Input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            inputMode="email"
            className="mt-1.5 h-12"
          />
        </div>
        <Button type="submit" size="lg" disabled={state.kind === "sending"} className="w-full">
          {state.kind === "sending" ? "Sending…" : "Email me a sign-in link"}
        </Button>
      </form>
      {google && (
        <>
          <div className="flex items-center gap-3 text-small text-slate" aria-hidden>
            <span className="h-px flex-1 bg-rule" />
            or
            <span className="h-px flex-1 bg-rule" />
          </div>
          <Button type="button" variant="outline" size="lg" onClick={signInWithGoogle} className="w-full">
            Continue with Google
          </Button>
        </>
      )}
      {state.kind === "error" && (
        <p
          role="alert"
          className="rounded-md border border-danger-edge bg-danger-wash px-3 py-2.5 text-small text-danger"
        >
          {state.message}
        </p>
      )}
    </div>
  );
}
