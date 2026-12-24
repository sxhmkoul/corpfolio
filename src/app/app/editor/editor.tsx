"use client";

import { ChevronDownIcon, ExternalLinkIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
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
import { visibleProfile } from "@/lib/profile/views";
import { updateSettings } from "../actions";
import {
  LinesField,
  ListEditor,
  Select,
  TagsField,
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
import { SetupChecklist } from "./setup-checklist";
import { applyArrangement, arrangementOf, makeLook, type Arrangement } from "@/lib/profile/looks";
import type { SiteLook } from "@/lib/profile/site-look";
import { addSection } from "@/lib/profile/site-order";
import { latestLibraryChange } from "../library/library-change";
import { openGroup, SitePanel } from "./site-panel";
import {
  BookingFields,
  CompareFields,
  FaqFields,
  GalleryFields,
  LogoFields,
  NowFields,
  VideoFields,
} from "./widget-editors";
import { WritingFields } from "./writing-editor";
import { useAutosave, type SaveState } from "./use-autosave";
import { usePreviewChannel } from "./use-preview-channel";

export function Editor({
  initial,
  username,
  host,
  updatedAt,
  published: initiallyPublished,
  template,
  customCssAllowed,
}: {
  initial: ProfileData;
  template: TemplateKey;
  username: string;
  host: string;
  updatedAt: string;
  published: boolean;
  /** False when custom CSS is turned off for every site. */
  customCssAllowed: boolean;
}) {
  const [data, setData] = useState(initial);
  const [published, setPublished] = useState(initiallyPublished);
  const [look, setLook] = useState<SiteLook>({ template, design: initial.design });
  const {
    frame: previewFrame,
    postLook,
    postCss,
    showPart,
    showOnceSaved,
    onLoad: onPreviewLoad,
  } = usePreviewChannel();
  // The preview follows the theme as it is on screen, without reloading.
  useEffect(() => postLook(look), [look, postLook]);
  const [previewView, setPreviewView] = useState<ViewKey>("recruiter");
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
    return { ...made, undo: () => arrange(before), redo: () => arrange(made.arrangement) };
  };

  const setWidgetList = <K extends Exclude<(typeof WIDGET_KEYS)[number], "booking">>(key: K) => {
    const change = setList(key);
    return (c: ListChange<ProfileData[K][number]>) => {
      change(c);
      showOnceSaved(key);
    };
  };

  /** A widget's fields can be filled in before it is on the page; this puts it there. */
  const addToSite = (key: SectionKey) =>
    data.site.sections.some((s) => s.key === key && s.hidden) && (
      <div className="flex flex-wrap items-center justify-between gap-3 border border-rule-strong px-3 py-2.5">
        <p className="text-small">This isn&apos;t on your site yet.</p>
        <Button
          size="sm"
          onClick={() => {
            setData((d) => ({ ...d, site: { ...d.site, sections: addSection(d.site.sections, key) } }));
            showOnceSaved(key);
          }}
        >
          Add it to your site
        </Button>
      </div>
    );

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 pt-6 pb-28 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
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
          </div>
          <div className="hidden lg:block">
            <SaveStatus state={save} onRetry={retryNow} />
          </div>
        </div>

        {showChecklist && <SetupChecklist steps={steps} onPublish={publish} />}

        <div className="flex flex-col gap-4">
          <Group
            id="group-site"
            title="Your site"
            hint="How your whole site looks, then each part of the page on its own."
          >
            <SitePanel
              key={revision}
              data={data}
              onSite={(change) => setData((d) => ({ ...d, site: change(d.site) }))}
              onShow={showPart}
              theme={{ look, onLook: setLook, onTry: tryLook }}
              customCss={{
                initial: initial.customCss,
                allowed: customCssAllowed,
                siteHref: published ? `/${username}?css=off` : "/preview?css=off",
                onCss: postCss,
              }}
            />
          </Group>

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
            <TextField
              label="Email"
              type="email"
              value={b.email}
              onChange={(email) => setBasics({ email })}
              maxLength={200}
              autoComplete="email"
              inputMode="email"
            />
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
            id="group-highlights"
            title="Highlights"
            hint={`Up to ${HIGHLIGHTS_MAX} results with numbers. Three strong ones beat six. Choose “Counting numbers” as the layout to have them count up.`}
          >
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

          <Group id="group-experience" title="Experience">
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

          <Group
            id="group-projects"
            title="Projects and case studies"
            hint="A live site, a GitHub repository or a write-up of private work. Readers open the project closest to their need first."
          >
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

          <Group
            id="group-writing"
            title="Writing and talks"
            hint="Articles, talks, videos and podcasts. Each shows as a preview card linking to where it lives."
          >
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
            id="group-services"
            title="Services"
            hint="For freelance work: what you offer, a starting price, and how long it takes."
          >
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

          <Group id="group-testimonials" title="Testimonials">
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

          <Group
            id="group-gallery"
            title="Gallery"
            hint="Photos, screens, artwork, events. Readers can open each one full size."
          >
            {addToSite("gallery")}
            <GalleryFields items={data.gallery} onChange={setWidgetList("gallery")} />
          </Group>

          <Group
            id="group-compare"
            title="Before and after"
            hint="Two pictures with a line readers drag to see what you changed."
          >
            {addToSite("compare")}
            <CompareFields items={data.compare} onChange={setWidgetList("compare")} />
          </Group>

          <Group
            id="group-video"
            title="Video"
            hint="A showreel, a talk or a product demo. Readers see your cover and watch it on YouTube, Vimeo or wherever it lives."
          >
            {addToSite("video")}
            <VideoFields items={data.video} onChange={setWidgetList("video")} />
          </Group>

          <Group
            id="group-logos"
            title="Logos"
            hint="Companies, clients or publications you've worked with. Only name ones you're allowed to."
          >
            {addToSite("logos")}
            <LogoFields items={data.logos} onChange={setWidgetList("logos")} />
          </Group>

          <Group
            id="group-now"
            title="Working on now"
            hint="What has your attention at the moment. Keep it current, or hide it."
          >
            {addToSite("now")}
            <NowFields items={data.now} onChange={setWidgetList("now")} />
          </Group>

          <Group
            id="group-faq"
            title="Questions and answers"
            hint="What people ask before they hire you: notice period, how you charge, where you can work."
          >
            {addToSite("faq")}
            <FaqFields items={data.faq} onChange={setWidgetList("faq")} />
          </Group>

          <Group
            id="group-booking"
            title="Booking link"
            hint="Let recruiters and clients pick a time. It opens the booking page you already use."
          >
            {addToSite("booking")}
            <BookingFields
              b={data.booking}
              onChange={(patch) => {
                setData((d) => ({ ...d, booking: { ...d.booking, ...patch } }));
                showOnceSaved("booking");
              }}
            />
          </Group>

          <Group id="group-skills" title="Skills">
            <TagsField label="Skills" value={data.skills} onChange={(v) => set("skills", v)} max={40} />
          </Group>

          <Group id="group-education" title="Education and certifications">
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
                    <TextField label="Started" value={e.start} onChange={(start) => update({ start })} maxLength={20} />
                    <TextField label="Finished" value={e.end} onChange={(end) => update({ end })} maxLength={20} />
                  </div>
                </>
              )}
            />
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
        </div>
      </div>

      <aside className="hidden min-w-0 lg:block">
        <div className="sticky top-20">
          <Tabs value={previewView} onValueChange={(v) => setPreviewView(v as ViewKey)}>
            <div className="flex items-center justify-between gap-3">
              <TabsList aria-label="Preview as">
                {VIEW_KEYS.map((v) => (
                  <TabsTrigger key={v} value={v}>
                    {VIEW_LABELS[v]}
                  </TabsTrigger>
                ))}
              </TabsList>
              <a
                href={`/preview?view=${previewView}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-small font-semibold text-postbox underline"
              >
                Open full size
                <ExternalLinkIcon className="size-3.5" aria-hidden />
              </a>
            </div>
            <div className="h-[calc(100vh-9rem)] overflow-hidden rounded-xl border bg-card">
              <iframe
                key={`${previewView}-${savedAt}`}
                ref={previewFrame}
                onLoad={onPreviewLoad}
                title={`Preview of your profile, ${VIEW_LABELS[previewView].toLowerCase()}`}
                src={`/preview?view=${previewView}&v=${encodeURIComponent(savedAt)}`}
                className="h-[125%] w-[125%] origin-top-left scale-[0.8]"
              />
            </div>
          </Tabs>
        </div>
      </aside>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t bg-background px-4 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <SaveStatus state={save} onRetry={retryNow} />
          <Link href="/preview?view=recruiter" className={buttonVariants({ variant: "outline" })}>
            Preview
          </Link>
        </div>
      </div>
    </div>
  );
}

function Group({
  id,
  title,
  hint,
  children,
  defaultOpen,
}: {
  id: string;
  title: string;
  hint?: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details id={id} open={defaultOpen} className="group scroll-mt-24 rounded-xl border bg-card">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-4 py-3 transition-colors hover:bg-ink/[0.03] sm:px-5 [&::-webkit-details-marker]:hidden">
        <span className="text-lead font-semibold">{title}</span>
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
