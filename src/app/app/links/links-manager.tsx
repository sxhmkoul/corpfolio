"use client";

import { CheckIcon, CopyIcon, Link2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { copyText } from "@/lib/client/copy";
import { cn } from "@/lib/utils";
import { VIEW_KEYS, VIEW_LABELS, type ShareLinkWithStats, type ViewKey } from "@/lib/profile/schema";
import { createShareLink, restoreShareLink, revokeShareLink } from "../actions";
import { group, groupPad, groupRow } from "@/components/ui/group";

const EXPIRY = { 0: "Never", 7: "In 7 days", 30: "In 30 days", 90: "In 90 days" } as const;

const selectClass =
  "mt-1.5 h-9 w-full rounded-md border border-input bg-card px-2.5 text-base md:text-small outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function LinksManager({ links, baseUrl }: { links: ShareLinkWithStats[]; baseUrl: string }) {
  const router = useRouter();
  const [label, setLabel] = useState("");
  const [view, setView] = useState<ViewKey>("recruiter");
  const [showConfidential, setShowConfidential] = useState(false);
  const [expiresInDays, setExpires] = useState<keyof typeof EXPIRY>(0);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<{ url: string; copied: boolean } | null>(null);
  const [pending, start] = useTransition();

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const res = await createShareLink({ label, view, showConfidential, expiresInDays });
      if (!res.ok) return setError(res.error);
      setError("");
      setLabel("");
      const url = baseUrl + res.value.token;
      const copied = await copyText(url);
      setCreated({ url, copied });
      if (copied) toast.success("Link created and copied");
      router.refresh();
    });
  };

  const active = links.filter((l) => !l.revokedAt);
  const off = links.filter((l) => l.revokedAt);

  return (
    <div className="mt-8 flex flex-col gap-10">
      <form onSubmit={create} className={`${group} ${groupPad}`}>
        <h2 className="text-lead font-semibold">New link</h2>
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="link-label" className="text-small font-semibold">
              Who is it for?
            </label>
            <Input
              id="link-label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={80}
              required
              autoComplete="off"
              placeholder="Priya at Razorpay, Senior PM role"
              className="mt-1.5"
              aria-describedby="link-label-hint"
            />
            <p id="link-label-hint" className="mt-1.5 text-caption text-slate">
              Only you see this name.
            </p>
          </div>
          <div>
            <label htmlFor="link-view" className="text-small font-semibold">
              Show
            </label>
            <select
              id="link-view"
              value={view}
              onChange={(e) => setView(e.target.value as ViewKey)}
              className={selectClass}
            >
              {VIEW_KEYS.map((v) => (
                <option key={v} value={v}>
                  {VIEW_LABELS[v]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="link-expiry" className="text-small font-semibold">
              Stops working
            </label>
            <select
              id="link-expiry"
              value={expiresInDays}
              onChange={(e) => setExpires(Number(e.target.value) as keyof typeof EXPIRY)}
              className={selectClass}
            >
              {Object.entries(EXPIRY).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap items-start justify-between gap-4 sm:col-span-2">
            <div className="min-w-0 flex-1 basis-40">
              <label htmlFor="link-confidential" className="text-small font-semibold">
                Include confidential work
              </label>
              <p id="link-confidential-hint" className="mt-1 text-caption text-slate">
                Shows NDA projects and real company names to this reader only.
              </p>
            </div>
            <Switch
              id="link-confidential"
              checked={showConfidential}
              onCheckedChange={setShowConfidential}
              aria-describedby="link-confidential-hint"
            />
          </div>
        </div>
        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-danger-edge bg-danger-wash px-3.5 py-2.5 text-small text-danger"
          >
            {error}
          </p>
        )}
        <Button type="submit" size="lg" disabled={pending} className="mt-5">
          {pending ? "Creating…" : "Create link"}
        </Button>
        {created && <CreatedLink url={created.url} copied={created.copied} />}
      </form>

      <section aria-labelledby="links-title">
        <h2 id="links-title" className="text-lead font-semibold">
          Your links
        </h2>
        {active.length === 0 ? (
          <div className={`${group} mt-3 flex items-start gap-3 p-5`}>
            <Link2Icon className="mt-0.5 size-5 shrink-0 text-slate" aria-hidden />
            <p className="text-small text-slate">
              {off.length
                ? "No active links. Make a new one above, or turn an old one back on below."
                : "No links yet. Make one for the next recruiter or client you contact, and you'll see here when they open it."}
            </p>
          </div>
        ) : (
          <ul className={`${group} mt-3`}>
            {active.map((l) => (
              <LinkRow key={l.id} link={l} url={baseUrl + l.token} />
            ))}
          </ul>
        )}
      </section>

      {off.length > 0 && (
        <section aria-labelledby="off-title">
          <h2 id="off-title" className="text-lead font-semibold text-slate">
            Turned off
          </h2>
          <ul className={`${group} mt-3`}>
            {off.map((l) => (
              <OffRow key={l.id} link={l} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** The new link, shown in a field so it can always be copied by hand if the clipboard is blocked. */
function CreatedLink({ url, copied }: { url: string; copied: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div role="status" className="mt-4 rounded-xl bg-postbox-wash p-3.5">
      <p className="text-small font-semibold">{copied ? "Link created and copied." : "Link created. Copy it below:"}</p>
      <Input
        ref={input}
        readOnly
        value={url}
        onFocus={(e) => e.currentTarget.select()}
        aria-label="New private link"
        className="mt-2 font-mono text-small"
      />
    </div>
  );
}

function LinkRow({ link, url }: { link: ShareLinkWithStats; url: string }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const expired = link.expiresAt !== null && new Date(link.expiresAt) < new Date();

  const copy = async () => {
    if (await copyText(url)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error("Couldn't copy. Open the link and copy it from the address bar.");
    }
  };

  const turnOff = () =>
    start(async () => {
      const res = await revokeShareLink(link.id);
      if (!res.ok) return void toast.error(res.error);
      router.refresh();
      toast(`Turned off the link for ${link.label}`, {
        action: {
          label: "Undo",
          onClick: async () => {
            await restoreShareLink(link.id);
            router.refresh();
          },
        },
      });
    });

  return (
    <li className={cn(groupRow, "flex-wrap items-start gap-x-4 gap-y-3 py-4")}>
      <div className="min-w-0 flex-1 basis-56">
        <p className="font-semibold break-words">{link.label}</p>
        <p className="mt-0.5 text-small text-slate">
          {VIEW_LABELS[link.view]}
          {link.showConfidential && ", with confidential work"}
          {link.expiresAt && (expired ? ", expired" : `, works until ${formatDay(link.expiresAt)}`)}
        </p>
        <OpenStatus link={link} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={copy} aria-label={`Copy link for ${link.label}`}>
          {copied ? <CheckIcon data-icon="inline-start" /> : <CopyIcon data-icon="inline-start" />}
          {copied ? "Copied" : "Copy link"}
        </Button>
        <AlertDialog>
          <AlertDialogTrigger render={<Button variant="ghost" disabled={pending} />}>Turn off</AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Turn off the link for {link.label}?</AlertDialogTitle>
              <AlertDialogDescription>
                Anyone who opens it will see a page saying it no longer works, and its PDF stops downloading. You can
                turn it back on later.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep it on</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={turnOff}>
                Turn off
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </li>
  );
}

function OffRow({ link }: { link: ShareLinkWithStats }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <li className={cn(groupRow, "flex-wrap gap-x-4 gap-y-2")}>
      <p className="min-w-0 flex-1 basis-56 text-slate">
        <span className="font-medium break-words text-ink">{link.label}</span>, opened {link.openCount}{" "}
        {link.openCount === 1 ? "time" : "times"}
      </p>
      <Button
        variant="outline"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await restoreShareLink(link.id);
            if (!res.ok) return void toast.error(res.error);
            router.refresh();
            toast.success(`The link for ${link.label} works again`);
          })
        }
      >
        {pending ? "Turning on…" : "Turn back on"}
      </Button>
    </li>
  );
}

function OpenStatus({ link }: { link: ShareLinkWithStats }) {
  if (!link.openCount) return <p className="mt-1.5 text-small text-slate">Not opened yet</p>;
  return (
    <p className="mt-1.5 flex items-start gap-2 text-small">
      <span aria-hidden className="mt-1.5 inline-block size-2.5 shrink-0 rounded-none bg-signal" />
      <span>
        Opened <span className="tabular">{link.openCount}</span> {link.openCount === 1 ? "time" : "times"}
        {link.openCount > 1 && link.firstOpenedAt ? `, first ${timeAgo(link.firstOpenedAt)}` : ""}, last{" "}
        {timeAgo(link.lastOpenedAt!)}
      </span>
    </p>
  );
}

function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function timeAgo(iso: string) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? "yesterday" : `${days} days ago`;
}
