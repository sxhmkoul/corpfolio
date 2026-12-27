"use client";

import { ChevronDownIcon, ExternalLinkIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ShareLink } from "@/components/share-link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { setupSteps } from "@/lib/profile/progress";
import {
  HIGHLIGHTS_MAX,
  projectSchema,
  REMOTE_OPTIONS,
  SECTION_KEYS,
  SECTION_LABELS,
  STATUS_OPTIONS,
  VIEW_KEYS,
  VIEW_LABELS,
  WIDGET_KEYS,
  writingSchema,
  type ProfileData,
  type SectionKey,
  type TemplateKey,
  type ViewKey,
} from "@/lib/profile/schema";
import { addableTo, onSite, showInView, visibleProfile, type OnSite } from "@/lib/profile/views";
import { updateSettings } from "../actions";
import {
  EmailField,
  LinesField,
  ListEditor,
  Select,
  TextArea,
  TextField,
  Toggle,
  applyListChange,
  newId,
  type ListChange,
} from "./fields";

/** The profile's top-level lists, each edited with a ListEditor. */
type ListKey =
  | "highlights"
  | "experience"
  | "projects"
  | "writing"
  | "services"
  | "testimonials"
  | "education"
  | "certifications"
  | "gallery"
  | "compare"
  | "video"
  | "logos"
  | "now"
  | "faq";
import { ProjectFields } from "./project-editor";
import { AddMenu } from "./add-menu";
import { EDITOR_SETS, type EditorSet } from "./groups";
import { PreviewFrame } from "./preview-frame";
import { SetupChecklist } from "./setup-checklist";
import { applyArrangement, arrangementOf, makeLook, type Arrangement } from "@/lib/profile/looks";
import { withArt } from "@/lib/profile/library";
import type { SiteLook } from "@/lib/profile/site-look";
import { latestLibraryChange } from "../library/library-change";
import { openGroup, SitePanel } from "./site-panel";
import { ThemeEditor } from "./theme-editor";
import {
  BookingFields,
  CompareFields,
  FaqFields,
  GalleryFields,
  LogoFields,
  NowFields,
  VideoFields,
} from "./widget-editors";
import { TagsField } from "./tags-field";
import { WritingFields } from "./writing-editor";
import { useAutosave, type SaveState } from "./use-autosave";
import { usePageParts } from "./use-page-parts";
import { usePreviewChannel } from "./use-preview-channel";

export function Editor({
  initial,
  username,
  host,
  publicUrl,
  defaultView,
  updatedAt,
  published: initiallyPublished,
  template,
  customCssAllowed,
}: {
  initial: ProfileData;
  template: TemplateKey;
  username: string;
  host: string;
  /** The whole address of the public page, to copy and share. */
  publicUrl: string;
  /** The view the public page shows. */
  defaultView: ViewKey;
  updatedAt: string;
  published: boolean;
  /** False when custom CSS is turned off for every site. */
  customCssAllowed: boolean;
}) {
  const [data, setData] = useState(initial);
  const [published, setPublished] = useState(initiallyPublished);
  const [look, setLook] = useState<SiteLook>({ template, design: initial.design });
  const preview = usePreviewChannel();
  const { postLook, postCss, showPart, showOnceSaved } = preview;
  const parts = usePageParts(data, setData, preview);
  // The preview follows the theme as it is on screen, without reloading.
  useEffect(() => postLook(look), [look, postLook]);
  const { state: save, savedAt, retryNow } = useAutosave(data, updatedAt);
  const steps = setupSteps(data, published);
  const showChecklist = !steps.every((st) => st.done);
  const emptyViews = VIEW_KEYS.filter((v) => visibleProfile(data, v).sections.length === 0);

  const publish = async () => {
    const res = await updateSettings({ published: true });
    if (res.ok) setPublished(true);
    return res.ok;
  };

  const set = <K extends keyof ProfileData>(key: K, value: ProfileData[K]) => setData((d) => ({ ...d, [key]: value }));
  /** Saves a list editor's change against the list as it is when the change lands. */
  const setList =
    <K extends ListKey>(key: K) =>
    (change: ListChange<ProfileData[K][number]>) =>
      setData((d) => ({ ...d, [key]: applyListChange(change, d[key] as ProfileData[K][number][]) }));
  const setBasics = (patch: Partial<ProfileData["basics"]>) =>
    setData((d) => ({ ...d, basics: { ...d.basics, ...patch } }));
  const b = data.basics;

  /** Counts changes made in the library, so the theme controls start again from the new look. */
  const [revision, setRevision] = useState(0);
  const seen = useRef<number | null>(null);
  // Next keeps this editor alive while other pages are open, and runs this each time it is shown again.
  useEffect(() => {
    const change = latestLibraryChange();
    if (seen.current !== null && change && change.id !== seen.current) {
      setData((d) => ({ ...d, site: change.site }));
      setLook(change.look);
      setRevision((n) => n + 1);
    }
    seen.current = change?.id ?? 0; // a new editor was loaded with everything chosen so far
    if (window.location.hash.startsWith("#group-")) openGroup(window.location.hash.slice(1));
  }, []);

  const recipe = useRef<string>(undefined);
  const arrange = (a: Arrangement) => setData((d) => ({ ...d, site: applyArrangement(d.site, a) }));
  /** Another finished look for the same content. The theme editor saves its theme half and offers the Undo. */
  const tryLook = () => {
    const made = makeLook(data, crypto.randomUUID(), recipe.current);
    recipe.current = made.recipe;
    const before = arrangementOf(data.site);
    arrange(made.arrangement);
    showPart("header");
    return {
      ...made,
      site: applyArrangement(data.site, made.arrangement),
      undo: () => arrange(before),
      redo: () => arrange(made.arrangement),
    };
  };

  const setWidgetList = <K extends Exclude<(typeof WIDGET_KEYS)[number], "booking">>(key: K) => {
    const change = setList(key);
    return (c: ListChange<ProfileData[K][number]>) => {
      change(c);
      showOnceSaved(key);
    };
  };

  /** What a closed row says about itself: how much is in it, and whether readers see it. */
  const meta = (key: SectionKey, amount: string) => {
    const state = onSite(data, key, defaultView);
    return [amount || "Empty", amount && state !== "empty" && OFF_SITE[state]].filter(Boolean).join(", ");
  };
  /** Anything filled in that readers of the public page don't see says so, with the way to change it. */
  const siteNotice = (key: SectionKey, what = "This") => {
    const hidden = data.site.sections.some((s) => s.key === key && s.hidden);
    const state = hidden ? "off" : onSite(data, key, defaultView);
    if (state === "off")
      return (
        <Notice action="Add it to your site" onAction={() => parts.show(key)}>
          {what} isn&apos;t on your site yet.
        </Notice>
      );
    if (state === "view")
      return (
        <Notice
          action="Show it there"
          onAction={() => {
            setData((d) => ({ ...d, views: showInView(d.views, defaultView, key) }));
            showOnceSaved(key);
          }}
        >
          Your public page is the {VIEW_LABELS[defaultView].toLowerCase()}, which leaves this out.
        </Notice>
      );
    if (state === "confidential")
      return (
        <Notice>All of this is confidential, so only private links that include confidential work show it.</Notice>
      );
    return null;
  };

  return (
    <main className="mx-auto grid max-w-6xl gap-8 px-4 pt-6 pb-28 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-display font-extrabold">Your profile</h1>
            <p className="text-small break-words text-slate">
              {published ? (
                <>
                  Live at{" "}
                  <a
                    className="font-semibold text-postbox underline"
                    href={`/${username}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {host}/{username}
                  </a>
                </>
              ) : (
                <>Your public page is off. Private links still work.</>
              )}
            </p>
            {published && <ShareLink url={publicUrl} title={b.name || username} className="mt-3" />}
          </div>
          <div className="hidden lg:block">
            <SaveStatus state={save} onRetry={retryNow} />
          </div>
        </div>

        {showChecklist && <SetupChecklist steps={steps} published={published} onPublish={publish} />}

        <EditorNav />

        <div className="flex flex-col gap-10">
          <GroupSet id="design">
            <Group
              id="group-look"
              title="Look"
              hint="Your words, pictures and section order stay as they are."
              defaultOpen
            >
              <ThemeEditor
                key={revision}
                look={look}
                onLook={setLook}
                onTry={tryLook}
                art={data.site.art}
                onArt={(art) => {
                  setData((d) => ({ ...d, site: withArt(d.site, art) }));
                  showPart("hero", true);
                }}
              />
            </Group>
            <Group
              id="group-site"
              title="Page layout"
              meta={`${data.site.sections.filter((s) => !s.hidden).length} sections`}
              hint="In the order readers see it. Choose a part to change its design, or drag its grip to move it. Sections with nothing in them yet stay off your site."
            >
              <SitePanel
                data={data}
                onSite={(change) => setData((d) => ({ ...d, site: change(d.site) }))}
                onShow={showPart}
                parts={parts}
                customCss={{
                  initial: initial.customCss,
                  allowed: customCssAllowed,
                  siteHref: published ? `/${username}?css=off` : "/preview?css=off",
                  onCss: postCss,
                }}
              />
            </Group>
            <Group
              id="group-views"
              title="What each view shows"
              hint="Recruiters and clients want different things. Pick the sections for each. Empty sections are hidden automatically."
            >
              {emptyViews.length > 0 && (
                <p role="status" className="rounded-md border border-signal-edge bg-signal-wash px-3 py-2.5 text-small">
                  {emptyViews.map((v) => VIEW_LABELS[v]).join(" and ")} {emptyViews.length > 1 ? "show" : "shows"} only
                  your name and contact details: none of the sections ticked for {emptyViews.length > 1 ? "them" : "it"}{" "}
                  have anything in them yet.
                </p>
              )}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-small">
                  <thead>
                    <tr className="text-slate">
                      <th className="py-2 pr-4 font-normal">Section</th>
                      {VIEW_KEYS.map((v) => (
                        <th key={v} className="px-2 py-2 text-center font-normal">
                          {VIEW_LABELS[v]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rule border-t border-rule">
                    {SECTION_KEYS.map((key) => (
                      <tr key={key}>
                        <td className="py-2.5 pr-4">{SECTION_LABELS[key]}</td>
                        {VIEW_KEYS.map((v) => {
                          const on = !data.views[v].hidden.includes(key);
                          return (
                            <td key={v} className="px-2 py-2.5 text-center">
                              <input
                                type="checkbox"
                                checked={on}
                                aria-label={`${SECTION_LABELS[key]} in ${VIEW_LABELS[v]}`}
                                className="size-5 accent-postbox"
                                onChange={() =>
                                  set("views", {
                                    ...data.views,
                                    [v]: {
                                      hidden: on
                                        ? [...data.views[v].hidden, key]
                                        : data.views[v].hidden.filter((k) => k !== key),
                                    },
                                  })
                                }
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Group>
          </GroupSet>

          <GroupSet id="essentials">
            <Group
              id="group-basics"
              title="The basics"
              hint="What a recruiter or client reads in the first ten seconds."
              defaultOpen
            >
              <TextField
                label="Name"
                value={b.name}
                onChange={(name) => setBasics({ name })}
                maxLength={80}
                autoComplete="name"
              />
              <TextField
                label="Headline"
                value={b.headline}
                onChange={(headline) => setBasics({ headline })}
                maxLength={140}
                placeholder="Product designer for fintech and B2B tools"
                hint="What you do and for whom, in one line."
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Status"
                  value={b.status}
                  onChange={(status) => setBasics({ status })}
                  options={STATUS_OPTIONS}
                />
                <Select
                  label="Work arrangement"
                  value={b.remote}
                  onChange={(remote) => setBasics({ remote })}
                  options={REMOTE_OPTIONS}
                />
              </div>
              <TextField
                label="Location"
                value={b.location}
                onChange={(location) => setBasics({ location })}
                maxLength={80}
                placeholder="Bengaluru, India"
              />
              <TextArea
                label="About"
                value={b.summary}
                onChange={(summary) => setBasics({ summary })}
                maxLength={800}
                rows={4}
                hint="Two or three sentences. Specific beats impressive."
              />
            </Group>
            <Group id="group-contact" title="Contact and links">
              <EmailField label="Email" value={b.email} onChange={(email) => setBasics({ email })} />
              <TextField
                label="Phone"
                type="tel"
                value={b.phone}
                onChange={(phone) => setBasics({ phone })}
                maxLength={40}
                autoComplete="tel"
                inputMode="tel"
              />
              <Toggle
                label="Show my phone number"
                checked={b.showPhone}
                onChange={(showPhone) => setBasics({ showPhone })}
                hint="Off by default. When on, your number appears on your page, PDF, contact card and business card. Shown in link previews too. Copies in chats can't be removed later."
              />
              <ListEditor
                items={b.links}
                onChange={(change) =>
                  setData((d) => ({ ...d, basics: { ...d.basics, links: applyListChange(change, d.basics.links) } }))
                }
                max={8}
                addLabel="Add a link"
                makeItem={() => ({ id: newId(), label: "", url: "" })}
                itemTitle={(l) => l.label || "New link"}
                render={(l, update) => (
                  <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
                    <TextField
                      label="Label"
                      value={l.label}
                      onChange={(label) => update({ label })}
                      placeholder="LinkedIn"
                      maxLength={40}
                    />
                    <TextField
                      label="Address"
                      value={l.url}
                      onChange={(url) => update({ url })}
                      placeholder="linkedin.com/in/you"
                      maxLength={500}
                      inputMode="url"
                    />
                  </div>
                )}
              />
            </Group>
            <Group
              id="group-projects"
              meta={meta("projects", count(data.projects, "project"))}
              title="Projects and case studies"
              hint="A live site, a GitHub repository or a write-up of private work. Readers open the project closest to their need first."
            >
              {siteNotice("projects")}
              <ListEditor
                items={data.projects}
                onChange={setList("projects")}
                max={12}
                addLabel="Add a project"
                makeItem={() => projectSchema.parse({ id: newId(), kind: "site" })}
                itemTitle={(p) => p.title || "New project"}
                render={(p, update) => <ProjectFields p={p} update={update} />}
              />
            </Group>
            <Group id="group-experience" meta={meta("experience", count(data.experience, "role"))} title="Experience">
              {siteNotice("experience")}
              <ListEditor
                items={data.experience}
                onChange={setList("experience")}
                max={20}
                addLabel="Add a role"
                makeItem={() => ({
                  id: newId(),
                  company: "",
                  companyDescription: "",
                  confidential: false,
                  role: "",
                  start: "",
                  end: "",
                  location: "",
                  bullets: [],
                })}
                itemTitle={(e) => [e.role, e.company].filter(Boolean).join(", ") || "New role"}
                render={(e, update) => (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <TextField label="Role" value={e.role} onChange={(role) => update({ role })} maxLength={80} />
                      <TextField
                        label="Company"
                        value={e.company}
                        onChange={(company) => update({ company })}
                        maxLength={80}
                      />
                    </div>
                    <Toggle
                      label="Keep the company name private"
                      checked={e.confidential}
                      onChange={(confidential) => update({ confidential })}
                      hint="Public pages show a description instead. Private links can show the real name."
                    />
                    {e.confidential && (
                      <TextField
                        label="Describe the company instead"
                        value={e.companyDescription}
                        onChange={(companyDescription) => update({ companyDescription })}
                        placeholder="A Series C payments company"
                        maxLength={80}
                      />
                    )}
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                      <TextField
                        label="Started"
                        value={e.start}
                        onChange={(start) => update({ start })}
                        placeholder="2022"
                        maxLength={20}
                      />
                      <TextField
                        label="Ended"
                        value={e.end}
                        onChange={(end) => update({ end })}
                        placeholder="Leave blank if current"
                        maxLength={20}
                      />
                      <div className="col-span-2 sm:col-span-1">
                        <TextField
                          label="Location"
                          value={e.location}
                          onChange={(location) => update({ location })}
                          maxLength={80}
                        />
                      </div>
                    </div>
                    <LinesField
                      label="What you did"
                      value={e.bullets}
                      onChange={(bullets) => update({ bullets })}
                      max={12}
                      hint="One point per line. Lead with the result: “Cut onboarding time from 9 days to 2.”"
                    />
                  </>
                )}
              />
            </Group>
          </GroupSet>

          <GroupSet id="proof">
            <Group
              id="group-highlights"
              meta={meta("highlights", count(data.highlights, "highlight"))}
              title="Highlights"
              hint={`Up to ${HIGHLIGHTS_MAX} results with numbers. Three strong ones beat six. Choose “Counting numbers” as the layout to have them count up.`}
            >
              {siteNotice("highlights")}
              <ListEditor
                items={data.highlights}
                onChange={setList("highlights")}
                max={HIGHLIGHTS_MAX}
                addLabel="Add a highlight"
                makeItem={() => ({ id: newId(), value: "", label: "" })}
                itemTitle={(h) => [h.value, h.label].filter(Boolean).join(" ") || "New highlight"}
                render={(h, update) => (
                  <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
                    <TextField
                      label="Number"
                      value={h.value}
                      onChange={(value) => update({ value })}
                      placeholder="38%"
                      maxLength={24}
                    />
                    <TextField
                      label="What it measures"
                      value={h.label}
                      onChange={(label) => update({ label })}
                      placeholder="fewer failed payments after the redesign"
                      maxLength={120}
                    />
                  </div>
                )}
              />
            </Group>
            <Group
              id="group-testimonials"
              meta={meta("testimonials", count(data.testimonials, "testimonial"))}
              title="Testimonials"
            >
              {siteNotice("testimonials")}
              <ListEditor
                items={data.testimonials}
                onChange={setList("testimonials")}
                max={10}
                addLabel="Add a testimonial"
                makeItem={() => ({ id: newId(), quote: "", name: "", role: "", company: "" })}
                itemTitle={(t) => t.name || "New testimonial"}
                render={(t, update) => (
                  <>
                    <TextArea
                      label="What they said"
                      value={t.quote}
                      onChange={(quote) => update({ quote })}
                      maxLength={600}
                    />
                    <div className="grid gap-4 sm:grid-cols-3">
                      <TextField label="Name" value={t.name} onChange={(name) => update({ name })} maxLength={80} />
                      <TextField label="Role" value={t.role} onChange={(role) => update({ role })} maxLength={80} />
                      <TextField
                        label="Company"
                        value={t.company}
                        onChange={(company) => update({ company })}
                        maxLength={80}
                      />
                    </div>
                  </>
                )}
              />
            </Group>
            <Group id="group-skills" meta={meta("skills", count(data.skills, "skill"))} title="Skills">
              {siteNotice("skills")}
              <TagsField
                label="Skills"
                value={data.skills}
                onChange={(v) => set("skills", v)}
                max={40}
                hint="Put your strongest first. Click one to rename it, and drag it to move it."
              />
            </Group>
            <Group
              id="group-education"
              meta={[
                meta("education", count(data.education, "entry", "entries")),
                data.certifications.length > 0 && meta("certifications", count(data.certifications, "certification")),
              ]
                .filter(Boolean)
                .join("; ")}
              title="Education and certifications"
            >
              {siteNotice("education", "Your education")}
              <ListEditor
                items={data.education}
                onChange={setList("education")}
                max={8}
                addLabel="Add education"
                makeItem={() => ({ id: newId(), school: "", degree: "", start: "", end: "" })}
                itemTitle={(e) => e.degree || e.school || "New education"}
                render={(e, update) => (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <TextField
                        label="Degree"
                        value={e.degree}
                        onChange={(degree) => update({ degree })}
                        maxLength={120}
                      />
                      <TextField
                        label="School"
                        value={e.school}
                        onChange={(school) => update({ school })}
                        maxLength={120}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <TextField
                        label="Started"
                        value={e.start}
                        onChange={(start) => update({ start })}
                        maxLength={20}
                      />
                      <TextField label="Finished" value={e.end} onChange={(end) => update({ end })} maxLength={20} />
                    </div>
                  </>
                )}
              />
              {data.certifications.length > 0 && siteNotice("certifications", "Your list of certifications")}
              <ListEditor
                items={data.certifications}
                onChange={setList("certifications")}
                max={12}
                addLabel="Add a certification"
                makeItem={() => ({ id: newId(), name: "", issuer: "", year: "" })}
                itemTitle={(c) => c.name || "New certification"}
                render={(c, update) => (
                  <div className="grid gap-4 sm:grid-cols-[1fr_1fr_6rem]">
                    <TextField
                      label="Certification"
                      value={c.name}
                      onChange={(name) => update({ name })}
                      maxLength={120}
                    />
                    <TextField
                      label="Issuer"
                      value={c.issuer}
                      onChange={(issuer) => update({ issuer })}
                      maxLength={120}
                    />
                    <TextField
                      label="Year"
                      value={c.year}
                      onChange={(year) => update({ year })}
                      maxLength={10}
                      inputMode="numeric"
                    />
                  </div>
                )}
              />
            </Group>
            <Group
              id="group-logos"
              meta={meta("logos", count(data.logos, "company", "companies"))}
              title="Logos"
              hint="Companies, clients or publications you've worked with. Only name ones you're allowed to."
            >
              {siteNotice("logos")}
              <LogoFields items={data.logos} onChange={setWidgetList("logos")} />
            </Group>
          </GroupSet>

          <GroupSet id="extras">
            <Group
              id="group-services"
              meta={meta("services", count(data.services, "service"))}
              title="Services"
              hint="For freelance work: what you offer, a starting price, and how long it takes."
            >
              {siteNotice("services")}
              <ListEditor
                items={data.services}
                onChange={setList("services")}
                max={8}
                addLabel="Add a service"
                makeItem={() => ({ id: newId(), name: "", description: "", startingPrice: "", turnaround: "" })}
                itemTitle={(s) => s.name || "New service"}
                render={(s, update) => (
                  <>
                    <TextField label="Service" value={s.name} onChange={(name) => update({ name })} maxLength={80} />
                    <TextArea
                      label="Description"
                      value={s.description}
                      onChange={(description) => update({ description })}
                      maxLength={400}
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <TextField
                        label="Starting price"
                        value={s.startingPrice}
                        onChange={(startingPrice) => update({ startingPrice })}
                        placeholder="From ₹60k"
                        maxLength={40}
                      />
                      <TextField
                        label="Turnaround"
                        value={s.turnaround}
                        onChange={(turnaround) => update({ turnaround })}
                        placeholder="5 days"
                        maxLength={40}
                      />
                    </div>
                  </>
                )}
              />
            </Group>
            <Group
              id="group-writing"
              meta={meta("writing", count(data.writing, "link"))}
              title="Writing and talks"
              hint="Articles, talks, videos and podcasts. Each shows as a preview card linking to where it lives."
            >
              {siteNotice("writing")}
              <ListEditor
                items={data.writing}
                onChange={setList("writing")}
                max={12}
                addLabel="Add a link"
                makeItem={() => writingSchema.parse({ id: newId() })}
                itemTitle={(w) => w.title || "New link"}
                render={(w, update) => <WritingFields w={w} update={update} />}
              />
            </Group>
            <Group
              id="group-gallery"
              meta={meta("gallery", count(data.gallery, "picture"))}
              title="Gallery"
              hint="Photos, screens, artwork, events. Readers can open each one full size."
            >
              {siteNotice("gallery")}
              <GalleryFields items={data.gallery} onChange={setWidgetList("gallery")} />
            </Group>
            <Group
              id="group-compare"
              meta={meta("compare", count(data.compare, "pair"))}
              title="Before and after"
              hint="Two pictures with a line readers drag to see what you changed."
            >
              {siteNotice("compare")}
              <CompareFields items={data.compare} onChange={setWidgetList("compare")} />
            </Group>
            <Group
              id="group-video"
              meta={meta("video", count(data.video, "video"))}
              title="Video"
              hint="A showreel, a talk or a product demo. Readers see your cover and watch it on YouTube, Vimeo or wherever it lives."
            >
              {siteNotice("video")}
              <VideoFields items={data.video} onChange={setWidgetList("video")} />
            </Group>
            <Group
              id="group-now"
              meta={meta("now", count(data.now, "item"))}
              title="Working on now"
              hint="What has your attention at the moment. Keep it current, or hide it."
            >
              {siteNotice("now")}
              <NowFields items={data.now} onChange={setWidgetList("now")} />
            </Group>
            <Group
              id="group-faq"
              meta={meta("faq", count(data.faq, "question"))}
              title="Questions and answers"
              hint="What people ask before they hire you: notice period, how you charge, where you can work."
            >
              {siteNotice("faq")}
              <FaqFields items={data.faq} onChange={setWidgetList("faq")} />
            </Group>
            <Group
              id="group-booking"
              meta={meta("booking", data.booking.url ? "1 link" : "")}
              title="Booking link"
              hint="Let recruiters and clients pick a time. It opens the booking page you already use."
            >
              {siteNotice("booking")}
              <BookingFields
                b={data.booking}
                onChange={(patch) => {
                  setData((d) => ({ ...d, booking: { ...d.booking, ...patch } }));
                  showOnceSaved("booking");
                }}
              />
            </Group>
          </GroupSet>
        </div>
      </div>

      <aside className="hidden min-w-0 lg:block">
        <div className="sticky top-20">
          <Tabs value={parts.view} onValueChange={(v) => parts.setView(v as ViewKey)}>
            <div className="flex items-center justify-between gap-3">
              <TabsList aria-label="Preview as">
                {VIEW_KEYS.map((v) => (
                  <TabsTrigger key={v} value={v}>
                    {VIEW_LABELS[v]}
                  </TabsTrigger>
                ))}
              </TabsList>
              <a
                href={`/preview?view=${parts.view}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-small font-semibold text-postbox underline"
              >
                Open full size
                <ExternalLinkIcon className="size-3.5" aria-hidden />
              </a>
            </div>
            <p className="text-caption text-slate">
              Click a part to change it. Point at one to add a section above or below it.
            </p>
            <PreviewFrame
              box={preview.box}
              src={`/preview?edit=1&view=${parts.view}${parts.trying && `&section=${parts.trying}`}&v=${encodeURIComponent(savedAt)}`}
              title={`Preview of your profile, ${VIEW_LABELS[parts.view].toLowerCase()}`}
              onLoad={preview.onLoad}
              className="h-[calc(100vh-10.75rem)] rounded-xl border bg-card"
            />
          </Tabs>
          <AddMenu
            box={preview.box}
            open={parts.adding?.open ?? false}
            at={parts.adding?.at}
            options={addableTo(data, parts.view).filter((key) => !parts.tried.includes(key))}
            onChoose={parts.addHere}
            onClose={parts.stopAdding}
          />
        </div>
      </aside>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t bg-background px-4 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <SaveStatus state={save} onRetry={retryNow} />
          <Link
            href={`/preview?view=recruiter&section=${parts.trying}`}
            className={buttonVariants({ variant: "outline" })}
          >
            Preview
          </Link>
        </div>
      </div>
    </main>
  );
}

const OFF_SITE: Record<Exclude<OnSite, "empty">, string> = {
  shown: "",
  off: "not on your site",
  view: "not on your public page",
  confidential: "private links only",
};

function Notice({ children, action, onAction }: { children: ReactNode; action?: string; onAction?: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border border-rule-strong px-3 py-2.5">
      <p className="min-w-0 flex-1 basis-48 text-small">{children}</p>
      {action && (
        <Button size="sm" onClick={onAction}>
          {action}
        </Button>
      )}
    </div>
  );
}

/** Straight to a set of rows, so the last one isn't a long scroll away. */
function EditorNav() {
  return (
    <nav aria-label="Parts of your profile" className="mb-6 border-b border-rule">
      <ul className="-mx-2 flex flex-wrap">
        {(Object.keys(EDITOR_SETS) as EditorSet[]).map((set) => (
          <li key={set}>
            <a
              href={`#set-${set}`}
              className="flex h-11 items-center px-2 text-small font-semibold underline-offset-4 hover:underline"
            >
              {EDITOR_SETS[set].title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Rows that belong together, under one heading. */
function GroupSet({ id, children }: { id: EditorSet; children: ReactNode }) {
  const { title, hint } = EDITOR_SETS[id];
  return (
    <section aria-labelledby={`set-${id}`}>
      <h2 id={`set-${id}`} className="scroll-mt-20 text-title font-semibold">
        {title}
      </h2>
      <p className="mt-0.5 text-small text-slate">{hint}</p>
      <div className="mt-3 border border-rule bg-card">{children}</div>
    </section>
  );
}

function Group({
  id,
  title,
  meta,
  hint,
  children,
  defaultOpen,
}: {
  id: string;
  title: string;
  /** How much is in it and whether readers see it, for the closed row. */
  meta?: string;
  hint?: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details id={id} open={defaultOpen} className="group scroll-mt-16 border-b border-rule last:border-b-0">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-4 px-4 py-3 transition-colors hover:bg-ink/[0.03] sm:px-5 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4">
          <span className="text-lead font-semibold">{title}</span>
          {meta && <span className="text-small text-slate">{meta}</span>}
        </span>
        <ChevronDownIcon
          aria-hidden
          className="size-5 shrink-0 text-slate transition-transform duration-200 ease-out-quint group-open:rotate-180"
        />
      </summary>
      <div className="flex flex-col gap-5 px-4 pb-5 sm:px-5">
        {hint && <p className="-mt-1 text-small text-slate">{hint}</p>}
        {children}
      </div>
    </details>
  );
}

/** "3 roles", or nothing for an empty list. */
const count = (list: unknown[], one: string, many = `${one}s`) =>
  list.length > 0 ? `${list.length} ${list.length === 1 ? one : many}` : "";

const SAVE_TEXT: Record<SaveState["kind"], string> = {
  saved: "All changes saved",
  dirty: "Unsaved changes",
  saving: "Saving…",
  retrying: "Couldn't save. Trying again…",
  offline: "You're offline. Your edits are kept here and save when you reconnect.",
  invalid: "",
};

function SaveStatus({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  const problem = state.kind === "retrying" || state.kind === "offline" || state.kind === "invalid";
  return (
    <div className="flex min-w-0 items-center gap-2">
      <p
        role="status"
        aria-live="polite"
        className={`min-w-0 text-small ${problem ? "font-semibold text-danger" : "text-slate"}`}
      >
        {state.kind === "invalid" ? state.message : SAVE_TEXT[state.kind]}
      </p>
      {state.kind === "retrying" && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          Retry now
        </Button>
      )}
    </div>
  );
}
