"use client";

import { CheckIcon, LoaderCircleIcon, XIcon } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useClaim } from "@/lib/client/claim";
import { STATUS_OPTIONS, type Status } from "@/lib/profile/schema";
import { usernameFrom } from "@/lib/profile/username";
import { checkUsername, claimUsername } from "./actions";
import { SetupSteps } from "./setup/steps";

type Availability =
  { kind: "idle" } | { kind: "checking" } | { kind: "free" } | { kind: "taken" | "invalid"; message: string };

const STATUS_CHOICES: { value: Status; label: string; hint: string }[] = [
  { value: "open_to_work", label: "A new job", hint: "Your page leads with experience and results." },
  { value: "taking_clients", label: "New clients", hint: "Your page leads with services and case studies." },
  { value: "both", label: "Both", hint: "You can send each reader the view that fits." },
  { value: "not_looking", label: "Neither right now", hint: "A page to keep up to date for later." },
];

export function Onboarding({ host, canImport }: { host: string; canImport: boolean }) {
  const [state, action, pending] = useActionState(claimUsername, null);
  // Until they type over them, the name is the one from the landing page and the link is made from the name.
  const claim = useClaim();
  const [typedName, setName] = useState<string | null>(null);
  const name = typedName ?? claim;
  const [headline, setHeadline] = useState("");
  const [typedUsername, setUsername] = useState<string | null>(null);
  const username = typedUsername ?? usernameFrom(name);
  const [status, setStatus] = useState<Status>("both");
  // The last answer from the server, tagged with the name it was for. While the
  // typed name has no answer yet, it is "checking"; derived, not stored.
  const [checked, setChecked] = useState<{ for: string; result: Availability } | null>(null);
  const availability: Availability =
    username.length < 3 ? { kind: "idle" } : checked?.for === username ? checked.result : { kind: "checking" };

  // Check the link a moment after typing stops.
  useEffect(() => {
    if (username.length < 3) return;
    let live = true;
    const t = setTimeout(async () => {
      let result: Availability;
      try {
        const res = await checkUsername(username);
        if (!res.ok) result = { kind: "invalid", message: res.error };
        else if (res.value.available) result = { kind: "free" };
        else result = { kind: "taken", message: `${username} is taken. Try another.` };
      } catch {
        result = { kind: "idle" };
      }
      if (live) setChecked({ for: username, result });
    }, 400);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [username]);

  return (
    <main className="mx-auto max-w-xl px-5 py-12 sm:py-16">
      <SetupSteps current="link" canImport={canImport} />
      <h1 className="mt-6 text-display font-extrabold">Choose your link</h1>
      <p className="mt-3 text-lead text-slate">
        This is the address you&apos;ll send to recruiters and clients. You can change it later, and you can always
        export everything.
      </p>
      <form action={action} className="mt-10 flex flex-col gap-7">
        <div>
          <label htmlFor="ob-name" className="text-small font-semibold">
            Your name
          </label>
          <Input
            id="ob-name"
            name="name"
            required
            maxLength={80}
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5"
          />
        </div>

        <div>
          <label htmlFor="ob-headline" className="text-small font-semibold">
            What you do <span className="font-normal text-slate">(optional)</span>
          </label>
          <Input
            id="ob-headline"
            name="headline"
            maxLength={140}
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            placeholder="Product designer for fintech and B2B tools"
            className="mt-1.5"
          />
        </div>

        <div>
          <label htmlFor="ob-username" className="text-small font-semibold">
            Link
          </label>
          <div className="mt-1.5 flex h-9 items-stretch overflow-hidden rounded-md border border-input bg-card focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
            <span className="flex max-w-[45%] items-center truncate bg-mist px-3 text-body text-slate">{host}/</span>
            <input
              id="ob-username"
              name="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
              minLength={3}
              maxLength={30}
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              className="min-w-0 flex-1 bg-transparent px-2 text-body outline-none"
              placeholder="your-name"
              aria-describedby="ob-username-status"
            />
          </div>
          <p
            id="ob-username-status"
            aria-live="polite"
            className="mt-1.5 flex min-h-5 items-center gap-1.5 text-caption"
          >
            {availability.kind === "checking" && (
              <>
                <LoaderCircleIcon className="size-3.5 animate-spin text-slate" aria-hidden />
                <span className="text-slate">Checking…</span>
              </>
            )}
            {availability.kind === "free" && (
              <>
                <CheckIcon className="size-3.5 text-postbox" aria-hidden />
                <span className="text-postbox">
                  {host}/{username} is yours if you want it.
                </span>
              </>
            )}
            {(availability.kind === "taken" || availability.kind === "invalid") && (
              <>
                <XIcon className="size-3.5 text-danger" aria-hidden />
                <span className="text-danger">{availability.message}</span>
              </>
            )}
            {availability.kind === "idle" && (
              <span className="text-slate">Lowercase letters, numbers and dashes. At least 3.</span>
            )}
          </p>
        </div>

        <fieldset>
          <legend className="text-small font-semibold">What are you looking for?</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {STATUS_CHOICES.map((c) => (
              <label
                key={c.value}
                className="flex cursor-pointer gap-3 rounded-xl border border-transparent bg-card p-3.5 transition-colors has-checked:border-postbox has-checked:bg-postbox-wash has-focus-visible:outline-2 has-focus-visible:outline-postbox"
              >
                <input
                  type="radio"
                  name="status"
                  value={c.value}
                  checked={status === c.value}
                  onChange={() => setStatus(c.value)}
                  className="mt-1 size-4 shrink-0 accent-postbox"
                />
                <span>
                  <span className="block text-small font-semibold">{c.label}</span>
                  <span className="block text-caption text-slate">{c.hint}</span>
                </span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-caption text-slate">Shown on your page as “{STATUS_OPTIONS[status]}”.</p>
        </fieldset>

        {state && !state.ok && (
          <p
            role="alert"
            className="rounded-md border border-danger-edge bg-danger-wash px-3 py-2.5 text-small text-danger"
          >
            {state.error}
          </p>
        )}
        <Button
          type="submit"
          size="lg"
          disabled={pending || availability.kind === "taken" || availability.kind === "invalid"}
          className="w-full"
        >
          {pending ? "Creating…" : "Create my profile"}
        </Button>
        <p className="-mt-3 text-center text-caption text-slate">Your page stays private until you publish it.</p>
      </form>
    </main>
  );
}
