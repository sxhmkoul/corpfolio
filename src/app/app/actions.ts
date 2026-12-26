"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { isSupabaseConfigured, supabaseUrl } from "@/lib/config";
import { profileTag } from "@/lib/profile/public";
import {
  STATUS_OPTIONS,
  TEMPLATE_KEYS,
  type TemplateKey,
  VIEW_KEYS,
  cardStyleSchema,
  emptyProfileData,
  profileDataSchema,
  projectSchema,
  usernameSchema,
  type ProfileData,
  type ShareLink,
  type Status,
} from "@/lib/profile/schema";
import { capturableUrl, capturer, githubRepo } from "@/lib/capture";
import { MAX_PDF_BYTES, extractProfile, importReader, importRefusal, mergeImport } from "@/lib/import";
import { media } from "@/lib/media";
import { MAX_IMAGE_BYTES, validateImage } from "@/lib/media/validate";
import type { CssDiagnostic } from "@/lib/custom-css/sanitise";
import { contentSave, cssSave, cssSwitch } from "@/lib/profile/save";
import { choosePart, parsePartChoice } from "@/lib/profile/library";
import { applyArrangement, canFill, chosenLook, makeLook, parseChoice, RECIPES } from "@/lib/profile/looks";
import { keepPrevious, previousOn, tradePrevious, type StoredSite } from "@/lib/profile/previous";
import { designReset, parseDesign, parseSiteLook, themeSwitch, type SiteLook } from "@/lib/profile/site-look";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { store } from "@/lib/store";
import { UsernameTakenError } from "@/lib/store/types";

export type ActionResult<T = undefined> = { ok: true; value: T } | { ok: false; error: string };

const ok = <T>(value: T): ActionResult<T> => ({ ok: true, value });
const fail = (error: string): ActionResult<never> => ({ ok: false, error });

async function ownProfile() {
  const user = await requireUser();
  const profile = await store.getProfileByUser(user.id);
  if (!profile) redirect("/app");
  return { user, profile };
}

/** Live check while typing a link on the first-run screen. */
export async function checkUsername(raw: string): Promise<ActionResult<{ available: boolean }>> {
  const user = await requireUser();
  const parsed = usernameSchema.safeParse(raw);
  if (!parsed.success) return fail(parsed.error.issues[0]!.message);
  return ok({ available: !(await store.isUsernameTaken(parsed.data, user.id)) });
}

const STATUS_KEYS = Object.keys(STATUS_OPTIONS) as [Status, ...Status[]];

/** First run: pick a link, say who you are, and create the profile (unpublished). */
export async function claimUsername(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  if (await store.getProfileByUser(user.id)) redirect("/app");

  const parsed = usernameSchema.safeParse(form.get("username"));
  if (!parsed.success) return fail(parsed.error.issues[0]!.message);
  const username = parsed.data;
  if (await store.isUsernameTaken(username)) return fail(`${username} is taken. Try another.`);

  const status = z.enum(STATUS_KEYS).catch("both").parse(form.get("status"));
  const data = emptyProfileData();
  data.basics.name = String(form.get("name") ?? "")
    .trim()
    .slice(0, 80);
  data.basics.headline = String(form.get("headline") ?? "")
    .trim()
    .slice(0, 140);
  data.basics.status = status;
  data.basics.email = user.email;
  data.setupStep = "import";
  try {
    await store.createProfile(user.id, username, data);
  } catch (err) {
    if (err instanceof UsernameTakenError) return fail(`${username} is taken. Try another.`);
    throw err;
  }
  redirect("/app/setup");
}

export async function saveProfile(input: unknown): Promise<ActionResult<{ updatedAt: string }>> {
  const { user, profile } = await ownProfile();
  const parsed = profileDataSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0]!;
    return fail(`Couldn't save: ${issue.path.join(" › ")}: ${issue.message}`);
  }
  // The card, site design and custom CSS have their own saves and are kept as stored. Images the save
  // drops are kept aside for a day, so Undo or an editor tab opened earlier can bring them back; ones
  // kept aside longer are deleted once the save is stored.
  const { data, expired } = contentSave(profile.data, parsed.data, user.id);
  const saved = await store.updateProfile(user.id, { data });
  updateTag(profileTag(profile.username));
  await media.remove(expired).catch(() => undefined);
  return ok({ updatedAt: saved.updatedAt });
}

/** Stores a project or writing image the owner chose and returns its key. The profile save that names it follows. */
export async function uploadImage(form: FormData): Promise<ActionResult<{ key: string }>> {
  const { user } = await ownProfile();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return fail("Choose an image to upload.");
  if (file.size > MAX_IMAGE_BYTES) return fail("Images can be up to 5 MB.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const check = validateImage(bytes);
  if (!check.ok) return fail(check.error);
  return ok({ key: await media.put(user.id, bytes, check.type) });
}

/** What capturing a project's link found, for the editor to merge into the project before it saves. */
export type ProjectCapture =
  | { kind: "repo"; title: string; repo: { description: string; languages: string[] }; capturedAt: string }
  | { kind: "site"; title: string; summary: string; shotKey: string | null; capturedAt: string };

/** Stores a captured screenshot, if it is a valid image, and returns its key. */
async function storeShot(ownerId: string, bytes: Uint8Array | null): Promise<string | null> {
  if (!bytes) return null;
  const check = validateImage(bytes);
  if (!check.ok) return null;
  // A storage failure loses only the screenshot, like a failed capture; the project is kept.
  return media.put(ownerId, bytes, check.type).catch(() => null);
}

/**
 * Captures a project's link when it's added and when the owner taps Refresh: a GitHub repository's
 * description and languages, or a live site's screenshot and title. Corpfolio never fetches the
 * link itself (KTD8). A failed capture leaves the project as it was, still usable.
 */
export async function captureProject(link: string, kind: "site" | "repo"): Promise<ActionResult<ProjectCapture>> {
  const { user } = await ownProfile();
  return captureLink(user.id, link, kind === "site" ? "site" : "repo");
}

async function captureLink(
  ownerId: string,
  link: string,
  kind: "site" | "repo",
): Promise<ActionResult<ProjectCapture>> {
  const url = capturableUrl(link);
  if (!url) return fail("Use a public web address that starts with http:// or https://.");
  const capturedAt = new Date().toISOString();

  // A live site is always a screenshot, even one hosted on github.com.
  const repo = kind === "repo" ? githubRepo(url) : null;
  if (repo) {
    const r = await capturer().repo(repo.owner, repo.name);
    if (!r.ok) {
      return fail(
        r.reason === "missing"
          ? "That repository is missing or private. Add it as a write-up instead and describe what you built."
          : "Couldn't reach GitHub just now. Your project is kept; try Refresh in a minute.",
      );
    }
    return ok({
      kind: "repo",
      title: r.value.name,
      repo: { description: r.value.description, languages: r.value.languages },
      capturedAt,
    });
  }

  const r = await capturer().page(url, { screenshot: true });
  if (!r.ok) {
    return fail(
      r.reason === "missing"
        ? "That address didn't open a page. Check it, or upload your own image of the work."
        : "Couldn't take a screenshot just now. Your project is kept; try Refresh, or upload your own image.",
    );
  }
  const shotKey = await storeShot(ownerId, r.value.screenshot);
  return ok({ kind: "site", title: r.value.title, summary: r.value.description, shotKey, capturedAt });
}

/** What capturing a writing or talk link found. */
export type WritingCapture = {
  title: string;
  description: string;
  source: string;
  imageKey: string | null;
  capturedAt: string;
};

/** Captures a writing or talk link's title, source and preview image when it's added or refreshed. */
export async function captureWriting(link: string): Promise<ActionResult<WritingCapture>> {
  const { user } = await ownProfile();
  const url = capturableUrl(link);
  if (!url) return fail("Use a public web address that starts with http:// or https://.");
  const r = await capturer().page(url, { screenshot: true });
  if (!r.ok) return fail("Couldn't read that page just now. The link is kept; try Refresh in a minute.");
  return ok({
    title: r.value.title,
    description: r.value.description,
    source: r.value.publisher,
    imageKey: await storeShot(user.id, r.value.screenshot),
    capturedAt: new Date().toISOString(),
  });
}

/** Finds a video's title. No picture: a screenshot of a video site shows its page, not the video. */
export async function captureVideo(link: string): Promise<ActionResult<{ title: string; capturedAt: string }>> {
  await ownProfile();
  const url = capturableUrl(link);
  if (!url) return fail("Use a public web address that starts with http:// or https://.");
  const r = await capturer().page(url, { screenshot: false });
  if (!r.ok) return fail("Couldn't read the title just now. The link is kept; you can type the title yourself.");
  return ok({ title: r.value.title, capturedAt: new Date().toISOString() });
}

/**
 * Reads a résumé or LinkedIn PDF with an AI service and fills the owner's empty fields from it. Nothing the
 * owner typed is overwritten, publishing is unchanged, and the PDF is never stored or logged.
 * Checks run before the paid call: availability, size, file signature, then the daily limit.
 */
export async function importResume(form: FormData): Promise<ActionResult<{ filled: string[] }>> {
  // filled names the parts that were empty and now hold imported details, e.g. ["name", "experience"].
  const { user, profile } = await ownProfile();
  const file = form.get("file");
  const size = file instanceof File ? file.size : 0;
  // Only a file within the size limit is read into memory.
  const bytes = size > 0 && size <= MAX_PDF_BYTES ? new Uint8Array(await (file as File).arrayBuffer()) : null;
  const checks = { available: importReader() !== null, size, bytes };
  const refusal = importRefusal({ ...checks, usedToday: 0 });
  if (refusal) return fail(refusal);
  // Recorded before counting, so parallel imports can't all see room under the daily limit: the
  // count includes this attempt. A refused attempt over the limit counts too.
  await store.recordImport(user.id);
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const usedToday = (await store.countImportsSince(user.id, dayAgo)) - 1;
  const overLimit = importRefusal({ ...checks, usedToday });
  if (overLimit) return fail(overLimit);

  const result = await extractProfile(bytes!);
  if (!result.ok) {
    return fail(
      result.reason === "unreadable"
        ? "Couldn't read this file. Try a text-based PDF, such as LinkedIn's Save to PDF, or fill in your details by hand."
        : "Import failed on our side. Try again in a minute.",
    );
  }
  const { data, filled } = mergeImport(profile.data, result.extraction, () => crypto.randomUUID());
  if (filled.length === 0) return ok({ filled: [] });
  await store.updateProfile(user.id, { data });
  updateTag(profileTag(profile.username));
  return ok({ filled });
}

/** Setup: leaves the PDF step, after an import or a skip, for the work step. */
export async function finishImportStep(): Promise<void> {
  const { user, profile } = await ownProfile();
  if (profile.data.setupStep === "import") {
    await store.updateProfile(user.id, { data: { ...profile.data, setupStep: "work" } });
  }
  redirect("/app/setup");
}

const setupWorkSchema = z
  .array(
    z.object({
      kind: z.enum(["site", "repo", "writeup"]),
      link: z.string().trim().max(500).default(""),
      title: z.string().trim().max(100).default(""),
      role: z.string().trim().max(200).default(""),
      problem: z.string().trim().max(600).default(""),
      work: z.string().trim().max(1200).default(""),
      outcome: z.string().trim().max(300).default(""),
    }),
  )
  .max(3);
export type SetupWork = z.input<typeof setupWorkSchema>[number];

/**
 * Setup's work step: turns up to three pieces of work into projects, capturing each link in
 * parallel, puts them before any imported projects, and opens the editor. An empty list skips the
 * step (AE7). A link that can't be captured still becomes a project, with the reason returned.
 */
export async function saveSetupWork(input: SetupWork[]): Promise<ActionResult<{ notes: string[] }>> {
  const { user, profile } = await ownProfile();
  const parsed = setupWorkSchema.safeParse(input);
  if (!parsed.success) return fail("Up to three pieces of work, each with a title or a link.");
  const items = parsed.data.filter((w) => (w.kind === "writeup" ? w.title : w.link));
  for (const w of items) {
    if (w.kind !== "writeup" && !capturableUrl(w.link)) {
      return fail(`${w.link} isn't a public web address. Use one that starts with https://.`);
    }
    if (w.kind === "repo" && !githubRepo(capturableUrl(w.link)!)) {
      return fail(`${w.link} isn't a GitHub repository address, such as https://github.com/you/project.`);
    }
  }

  const notes: string[] = [];
  const captured = await Promise.all(
    items.map((w) => (w.kind === "writeup" ? null : captureLink(user.id, w.link, w.kind))),
  );
  const projects = items.map((w, i) => {
    const c = captured[i];
    if (c && !c.ok) notes.push(`${w.title || w.link}: ${c.error}`);
    const got = c?.ok ? c.value : null;
    return projectSchema.parse({
      id: crypto.randomUUID(),
      kind: w.kind,
      link: w.kind === "writeup" ? "" : w.link,
      title: (w.title || got?.title || w.link).slice(0, 100),
      role: w.role,
      problem: w.problem,
      work: w.work,
      outcome: w.outcome,
      ...(got?.kind === "site" ? { shotKey: got.shotKey ?? "", capturedAt: got.capturedAt } : {}),
      ...(got?.kind === "repo" ? { repo: got.repo, capturedAt: got.capturedAt } : {}),
    });
  });

  const data = {
    ...profile.data,
    projects: [...projects, ...profile.data.projects].slice(0, 12),
    setupStep: "done" as const,
  };
  const ready = profileDataSchema.parse(data);
  // A new site starts with a finished look of its own, so two people who change nothing still don't match.
  const first = profile.data.setupStep !== "done" ? makeLook(ready, profile.username) : null;
  await store.updateProfile(
    user.id,
    first
      ? {
          template: first.look.template,
          data: { ...ready, design: first.look.design, site: applyArrangement(ready.site, first.arrangement) },
        }
      : { data: ready },
  );
  return ok({ notes });
}

/** Card screen: stock colour, typeface and layout of the business card. */
export async function saveCardStyle(input: unknown): Promise<ActionResult> {
  const { user, profile } = await ownProfile();
  const parsed = cardStyleSchema.safeParse(input);
  if (!parsed.success) return fail("That card style isn't valid.");
  await store.updateProfile(user.id, { data: { ...profile.data, card: parsed.data } });
  // The card is the public link preview, so its address and image change with it.
  updateTag(profileTag(profile.username));
  return ok(undefined);
}

/**
 * Checks and stores the owner's custom CSS. Returns what will be served and what was dropped; a sheet the
 * checker refuses saves nothing, and the last saved one stays live.
 */
export async function saveCustomCss(
  source: unknown,
): Promise<ActionResult<{ css: string; diagnostics: CssDiagnostic[] }>> {
  const { user, profile } = await ownProfile();
  if (typeof source !== "string") return fail("That CSS couldn't be read.");
  const r = cssSave(profile.data, source, user.id);
  if (!r.ok) return fail(r.reason);
  await store.updateProfile(user.id, { data: r.data });
  updateTag(profileTag(profile.username));
  await media.remove(r.expired).catch(() => undefined);
  const c = r.data.customCss;
  return ok({ css: c.css, diagnostics: c.diagnostics });
}

/** Starts or stops serving the owner's saved CSS. Separate from saving it, so it works while their text is refused. */
export async function switchCustomCss(enabled: unknown): Promise<ActionResult> {
  const { user, profile } = await ownProfile();
  if (typeof enabled !== "boolean") return fail("That setting couldn't be read.");
  await store.updateProfile(user.id, { data: cssSwitch(profile.data, enabled) });
  updateTag(profileTag(profile.username));
  return ok(undefined);
}

type OwnProfile = Awaited<ReturnType<typeof ownProfile>>["profile"];
const storedSite = ({ template, data }: OwnProfile): StoredSite => ({
  look: { template, design: data.design },
  site: data.site,
});

/**
 * Stores a starter theme and design together, so the two can never disagree. `keep` keeps the design it
 * replaces, for changes that replace all of it.
 */
async function storeLook(userId: string, profile: OwnProfile, look: SiteLook, keep = false) {
  const now = storedSite(profile);
  const { data } = profile;
  const previousDesign = keep ? keepPrevious(data.previousDesign, now, { ...now, look }) : data.previousDesign;
  await store.updateProfile(userId, {
    template: look.template,
    data: { ...data, design: look.design, previousDesign },
  });
  updateTag(profileTag(profile.username));
}

/** Saves the owner's changes to their theme: colours, font pairing, corners, spacing and heading weight. */
export async function saveSiteDesign(input: unknown): Promise<ActionResult> {
  const { user, profile } = await ownProfile();
  const design = parseDesign(input);
  if (!design) return fail("Those theme changes aren't valid.");
  await storeLook(user.id, profile, { template: profile.template, design });
  return ok(undefined);
}

/** Picks another starter theme. Its colours and font replace the old theme's; corners, spacing and weight carry over. */
export async function chooseTheme(template: unknown): Promise<ActionResult<SiteLook & { previous: SiteLook }>> {
  const { user, profile } = await ownProfile();
  if (!TEMPLATE_KEYS.includes(template as TemplateKey)) return fail("That theme isn't available.");
  const look = themeSwitch(profile.data.design, template as TemplateKey);
  await storeLook(user.id, profile, look, true);
  return ok({ ...look, previous: { template: profile.template, design: profile.data.design } });
}

/** Clears every change to the theme and keeps the starter theme. Custom CSS is not touched. */
export async function resetDesign(): Promise<ActionResult<SiteLook & { previous: SiteLook }>> {
  const { user, profile } = await ownProfile();
  const look = designReset(profile.template);
  await storeLook(user.id, profile, look, true);
  return ok({ ...look, previous: { template: profile.template, design: profile.data.design } });
}

export type SiteChange = StoredSite & { previous: StoredSite };

/** Works out which design to keep from what was kept before, the site as it was and the site as it will be. */
type Keep = typeof keepPrevious;

/** Stores a look and page together. Pictures the change drops are kept aside for a day, as any save does. */
async function storeSite(next: (now: StoredSite, data: ProfileData) => StoredSite | string, keep?: Keep) {
  const { user, profile } = await ownProfile();
  const previous = storedSite(profile);
  const change = next(previous, profile.data);
  if (typeof change === "string") return fail(change);
  const { data, expired } = contentSave(profile.data, { ...profile.data, site: change.site }, user.id);
  const previousDesign = keep ? keep(data.previousDesign, previous, change) : data.previousDesign;
  await store.updateProfile(user.id, {
    template: change.look.template,
    data: { ...data, design: change.look.design, previousDesign },
  });
  updateTag(profileTag(profile.username));
  await media.remove(expired).catch(() => undefined);
  return ok({ ...change, previous });
}

/** Library: puts a finished look on the owner's site. It is made here from their own profile, as its preview was. */
export async function applyLook(input: unknown): Promise<ActionResult<SiteChange>> {
  const { user } = await ownProfile();
  const choice = parseChoice(input);
  if (!choice) return fail("That look isn't in the library any more. Reload the page.");
  return storeSite((now, data) => {
    if (!canFill(data, choice.recipe)) return `This look needs ${RECIPES[choice.recipe]!.needs}.`;
    const { look, arrangement } = chosenLook(data, user.id, choice);
    return { look, site: applyArrangement(now.site, arrangement) };
  }, keepPrevious);
}

/** Library: puts back the design a look replaced, however long ago, and keeps the one being left. */
export async function restorePreviousDesign(): Promise<ActionResult<SiteChange>> {
  return storeSite(
    (now, data) => previousOn(data.previousDesign, now) ?? "Your site already has that design.",
    (_, now, next) => tradePrevious(now, next),
  );
}

/** Library: gives one part of the page another design, and shows the section if it was hidden. */
export async function applyPartDesign(input: unknown): Promise<ActionResult<SiteChange>> {
  const choice = parsePartChoice(input);
  if (!choice) return fail("That design isn't in the library any more. Reload the page.");
  return storeSite((now) => ({ ...now, site: choosePart(now.site, choice) }));
}

/** A look and page sent back by the owner's browser, checked like any save. Null when it isn't one. */
function parseStoredSite(input: unknown): StoredSite | null {
  const { look, site } = (input ?? {}) as Partial<Record<keyof StoredSite, unknown>>;
  const parsed = profileDataSchema.safeParse({ site });
  const parsedLook = parseSiteLook(look);
  return parsed.success && parsedLook ? { look: parsedLook, site: parsed.data.site } : null;
}

/** Undo for the library: puts back the look and page the owner just had. */
export async function restoreSite(input: unknown): Promise<ActionResult<SiteChange>> {
  const back = parseStoredSite(input);
  return back ? storeSite(() => back) : fail("That can't be put back.");
}

/** Editor: puts on a finished look made there, and keeps the design it replaces. */
export async function wearLook(input: unknown): Promise<ActionResult<SiteChange>> {
  const next = parseStoredSite(input);
  return next ? storeSite(() => next, keepPrevious) : fail("That look can't be used. Reload the page.");
}

/** Undo for a theme switch or reset: puts a look the owner just had back. */
export async function restoreSiteLook(input: unknown): Promise<ActionResult<SiteLook>> {
  const { user, profile } = await ownProfile();
  const look = parseSiteLook(input);
  if (!look) return fail("That look can't be restored.");
  await storeLook(user.id, profile, look);
  return ok(look);
}

const settingsSchema = z.object({
  defaultView: z.enum(VIEW_KEYS).optional(),
  published: z.boolean().optional(),
});

export async function updateSettings(input: z.input<typeof settingsSchema>): Promise<ActionResult> {
  const { user, profile } = await ownProfile();
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return fail("Those settings aren't valid.");
  await store.updateProfile(user.id, parsed.data);
  updateTag(profileTag(profile.username));
  return ok(undefined);
}

export async function changeUsername(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const { user, profile } = await ownProfile();
  const parsed = usernameSchema.safeParse(form.get("username"));
  if (!parsed.success) return fail(parsed.error.issues[0]!.message);
  const username = parsed.data;
  if (username === profile.username) return ok(undefined);
  if (await store.isUsernameTaken(username, user.id)) return fail(`${username} is taken. Try another.`);
  try {
    await store.changeUsername(user.id, username);
  } catch (err) {
    // Someone took it between the check and the write.
    if (err instanceof UsernameTakenError) return fail(`${username} is taken. Try another.`);
    throw err;
  }
  updateTag(profileTag(profile.username));
  updateTag(profileTag(username));
  return ok(undefined);
}

const newLinkSchema = z.object({
  label: z.string().trim().min(1, "Add a name so you can tell links apart.").max(80),
  view: z.enum(VIEW_KEYS),
  showConfidential: z.boolean(),
  expiresInDays: z.number().int().min(0).max(365),
});

export async function createShareLink(input: z.input<typeof newLinkSchema>): Promise<ActionResult<ShareLink>> {
  const { user } = await ownProfile();
  const parsed = newLinkSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]!.message);
  const { expiresInDays, ...rest } = parsed.data;
  const expiresAt = expiresInDays > 0 ? new Date(Date.now() + expiresInDays * 86_400_000).toISOString() : null;
  return ok(await store.createShareLink(user.id, { ...rest, expiresAt }));
}

export async function revokeShareLink(linkId: string): Promise<ActionResult> {
  const { user } = await ownProfile();
  await store.revokeShareLink(user.id, z.uuid().parse(linkId));
  return ok(undefined);
}

/** Undo for revokeShareLink: the same address works again. */
export async function restoreShareLink(linkId: string): Promise<ActionResult> {
  const { user } = await ownProfile();
  await store.restoreShareLink(user.id, z.uuid().parse(linkId));
  return ok(undefined);
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}

export async function deleteAccount(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const { user, profile } = await ownProfile();
  if (
    String(form.get("confirm") ?? "")
      .trim()
      .toLowerCase() !== profile.username
  ) {
    return fail(`Type ${profile.username} to confirm.`);
  }
  // Images go first: if storage fails, the account is still whole and the owner can try again.
  try {
    await media.removeOwner(user.id);
  } catch {
    return fail("Couldn't delete your images just now. Nothing was deleted; try again in a minute.");
  }
  await store.deleteAccountData(user.id);
  updateTag(profileTag(profile.username));

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
    const admin = createClient(supabaseUrl, process.env.SUPABASE_SECRET_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    await admin.auth.admin.deleteUser(user.id);
  }
  redirect("/");
}
