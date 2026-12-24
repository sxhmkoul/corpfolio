"use client";

import { DownloadIcon } from "lucide-react";
import { useActionState, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { ShareLink } from "@/components/share-link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { group, groupPad, groupRow } from "@/components/ui/group";
import { Switch } from "@/components/ui/switch";
import { VIEW_KEYS, VIEW_LABELS, type ViewKey } from "@/lib/profile/schema";
import { cn } from "@/lib/utils";
import { changeUsername, deleteAccount, signOut, updateSettings } from "../actions";

const sectionTitle = "text-lead font-semibold";

export function SettingsForm(props: {
  host: string;
  username: string;
  publicUrl: string;
  email: string;
  canSignOut: boolean;
  defaultView: ViewKey;
  published: boolean;
}) {
  const [defaultView, setDefaultView] = useState(props.defaultView);
  const [published, setPublished] = useState(props.published);
  const [, start] = useTransition();

  /** Optimistic: show the change at once, roll it back if the save fails. */
  const apply = (patch: Parameters<typeof updateSettings>[0], note: string, rollback: () => void) =>
    start(async () => {
      try {
        const res = await updateSettings(patch);
        if (res.ok) toast.success(note);
        else {
          rollback();
          toast.error(res.error);
        }
      } catch {
        rollback();
        toast.error("Couldn't save that change. Check your connection and try again.");
      }
    });

  return (
    <div className="mt-8 flex flex-col gap-10">
      <section aria-labelledby="s-public">
        <h2 id="s-public" className={sectionTitle}>
          Public page
        </h2>
        <div className={`${group} mt-3`}>
          <div className={groupRow}>
            <div className="min-w-0 flex-1">
              <label htmlFor="s-published" className="font-semibold break-words">
                Anyone with {props.host}/{props.username} can see my page
              </label>
              <p className="mt-0.5 text-small text-slate">Turn this off to share only through private links.</p>
            </div>
            <Switch
              id="s-published"
              checked={published}
              onCheckedChange={(on) => {
                setPublished(on);
                apply({ published: on }, on ? "Your page is live" : "Your public page is off", () => setPublished(!on));
              }}
            />
          </div>
          {published && (
            <div className={cn(groupRow, "flex-wrap gap-y-2")}>
              <p className="mr-auto min-w-0 text-small break-all">
                {props.host}/{props.username}
              </p>
              <ShareLink url={props.publicUrl} title={props.username} />
            </div>
          )}
          <div className={cn(groupRow, "flex-wrap gap-y-2")}>
            <label htmlFor="s-view" className="mr-auto font-semibold">
              Public page shows
            </label>
            <select
              id="s-view"
              value={defaultView}
              onChange={(e) => {
                const v = e.target.value as ViewKey;
                const before = defaultView;
                setDefaultView(v);
                apply({ defaultView: v }, `Public page now shows the ${VIEW_LABELS[v].toLowerCase()}`, () =>
                  setDefaultView(before),
                );
              }}
              className="h-9 rounded-md border border-input bg-card px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-small"
            >
              {VIEW_KEYS.map((v) => (
                <option key={v} value={v}>
                  {VIEW_LABELS[v]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <UsernameForm host={props.host} username={props.username} />

      <section aria-labelledby="s-data">
        <h2 id="s-data" className={sectionTitle}>
          Your data
        </h2>
        <div className={`${group} ${groupPad} mt-3`}>
          <p className="max-w-[40rem] text-small text-slate">
            Download everything we hold for your profile as a JSON file. It&apos;s free and always will be, so
            you&apos;re never locked in.
          </p>
          {/* A file download from a route handler, not a page. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/app/export" className={`${buttonVariants({ variant: "outline" })} mt-3`}>
            <DownloadIcon data-icon="inline-start" />
            Export my data
          </a>
        </div>
      </section>

      <section aria-labelledby="s-account">
        <h2 id="s-account" className={sectionTitle}>
          Account
        </h2>
        <div className={`${group} mt-3`}>
          <div className={cn(groupRow, "flex-wrap gap-y-2")}>
            <p className="mr-auto min-w-0 text-small break-words text-slate">
              Signed in as <span className="font-semibold text-ink">{props.email}</span>
            </p>
            {props.canSignOut && (
              <form action={signOut}>
                <Button type="submit" variant="outline">
                  Sign out
                </Button>
              </form>
            )}
          </div>
        </div>
      </section>

      <DeleteForm username={props.username} />
    </div>
  );
}

function UsernameForm({ host, username }: { host: string; username: string }) {
  const [state, action, pending] = useActionState(changeUsername, null);
  const [value, setValue] = useState(username);
  useEffect(() => {
    if (state?.ok) toast.success("Link changed");
  }, [state]);
  return (
    <section aria-labelledby="s-link">
      <h2 id="s-link" className={sectionTitle}>
        Your link
      </h2>
      <div className={`${group} ${groupPad} mt-3`}>
        <p className="max-w-[40rem] text-small text-slate">
          If you change it, {host}/{username} keeps forwarding to the new link, so links you&apos;ve already sent and
          printed QR codes keep working. Nobody else can take your old link.
        </p>
        <form action={action} className="mt-3 flex max-w-lg flex-wrap gap-2">
          <div className="flex h-9 min-w-0 flex-1 basis-64 overflow-hidden rounded-md border border-input bg-card focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
            <span className="flex max-w-[50%] items-center truncate bg-mist px-3 text-small text-slate">{host}/</span>
            <input
              name="username"
              value={value}
              onChange={(e) => setValue(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
              required
              minLength={3}
              maxLength={30}
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              className="min-w-0 flex-1 bg-transparent px-2 text-body outline-none"
              aria-label="Your link"
            />
          </div>
          <Button type="submit" variant="outline" disabled={pending || value === username}>
            {pending ? "Changing…" : "Change link"}
          </Button>
        </form>
        {state && !state.ok && (
          <p role="alert" className="mt-2 text-small text-danger">
            {state.error}
          </p>
        )}
      </div>
    </section>
  );
}

function DeleteForm({ username }: { username: string }) {
  const [state, action, pending] = useActionState(deleteAccount, null);
  const [typed, setTyped] = useState("");
  return (
    <section aria-labelledby="s-delete" className="rounded-xl border border-danger-edge bg-danger-wash p-4 sm:p-5">
      <h2 id="s-delete" className={sectionTitle}>
        Delete my account
      </h2>
      <p className="mt-1 max-w-[40rem] text-small">
        This deletes your profile, your private links and their history. Your page and links stop working immediately.
        Export first if you want a copy.
      </p>
      <form action={action} className="mt-3 flex max-w-lg flex-wrap gap-2">
        <Input
          name="confirm"
          required
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder={`Type ${username} to confirm`}
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          className="min-w-0 flex-1 basis-56 border-danger-edge"
          aria-label={`Type ${username} to confirm`}
        />
        <Button
          type="submit"
          disabled={pending || typed !== username}
          className="bg-danger text-white hover:bg-danger/90"
        >
          {pending ? "Deleting…" : "Delete account"}
        </Button>
      </form>
      {state && !state.ok && (
        <p role="alert" className="mt-2 text-small text-danger">
          {state.error}
        </p>
      )}
    </section>
  );
}
