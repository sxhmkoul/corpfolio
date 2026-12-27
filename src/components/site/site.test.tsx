import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { sampleProfile } from "@/lib/profile/sample";
import {
  SECTION_KEYS,
  SECTION_LAYOUTS,
  WIDGET_KEYS,
  profileDataSchema,
  type ProfileData,
  type TemplateKey,
} from "@/lib/profile/schema";
import { FOOTER_LAYOUTS, HEADER_LAYOUTS, HERO_LAYOUTS, keysOf } from "@/lib/profile/site-options";
import { visibleProfile } from "@/lib/profile/views";
import { SITE_HOOKS } from "./hooks";
import { tileImage } from "./project-media";
import { Site } from "./site";

// next/font only works inside a Next build; the site just needs class names from it.
vi.mock("@/lib/fonts", () => {
  const font = (v: string) => ({ variable: v, className: v });
  return {
    inter: font("f-inter"),
    newsreader: font("f-minimal"),
    syne: font("f-studio"),
    plexCondensed: font("f-ledger"),
  };
});
vi.mock("./site-fonts", () => ({ siteFontClasses: "f-pairings" }));

const ctx = (data: ProfileData, opts: { view?: "recruiter" | "client"; showConfidential?: boolean } = {}) => ({
  profile: visibleProfile(data, opts.view ?? "recruiter", { showConfidential: opts.showConfidential }),
  username: "ananya",
  updatedAt: "2026-12-01T00:00:00.000Z",
  links: { pdf: "/ananya/resume.pdf", vcf: "/ananya/contact.vcf" },
  card: { qrSvg: "<svg></svg>", host: "corpfolio.test/ananya", details: ["ananya@example.com"] },
});
const render = (data: ProfileData, theme: TemplateKey = "minimal", opts = {}) =>
  renderToStaticMarkup(<Site theme={theme} {...ctx(data, opts)} />);

/** The sample with something in every widget. */
const stocked = profileDataSchema.parse({
  ...sampleProfile,
  gallery: [
    { id: "g1", imageKey: "u/gallery00.png", caption: "Launch day", width: 1600, height: 900 },
    { id: "g2", imageKey: "u/gallery01.png", width: 800, height: 1200 },
    { id: "g3", caption: "Never uploaded" },
  ],
  compare: [
    {
      id: "c1",
      title: "Checkout",
      note: "Four steps became one.",
      beforeKey: "u/before000.png",
      afterKey: "u/after0000.png",
    },
    { id: "c2", title: "Half done", beforeKey: "u/before001.png" },
  ],
  booking: { url: "cal.com/ananya", length: "30 minutes", place: "Google Meet" },
  video: [
    { id: "v1", url: "youtu.be/abc", title: "Showreel", length: "2:40", imageKey: "u/cover0000.png" },
    { id: "v2", url: "javascript:alert(1)", title: "Bad address" },
  ],
  logos: [
    { id: "l1", name: "Acme", imageKey: "u/logo00000.png", url: "acme.example" },
    { id: "l2", name: "Globex", url: "javascript:alert(1)" },
    { id: "l3" },
  ],
  now: [{ id: "n1", title: "Refunds for small shops", since: "March 2026", url: "example.com/refunds" }, { id: "n2" }],
  faq: [
    { id: "f1", question: "How soon can you start?", answer: "In four weeks." },
    { id: "f2", question: "Not answered yet" },
  ],
});

/** The same data with exactly these sections shown, in this order, with optional layouts. */
function withSite(data: ProfileData, shown: [string, string?][]): ProfileData {
  const keys = shown.map(([k]) => k);
  return profileDataSchema.parse({
    ...data,
    site: {
      sections: [
        ...shown.map(([key, layout]) => ({ key, hidden: false, layout: layout ?? "" })),
        ...SECTION_KEYS.filter((k) => !keys.includes(k)).map((key) => ({ key, hidden: true })),
      ],
    },
  });
}

const sectionOrder = (html: string) => [...html.matchAll(/<section id="([a-z]+)" aria-labelledby/g)].map((m) => m[1]);

describe("Site", () => {
  it.each(["minimal", "studio", "ledger"] as const)(
    "renders the sample in the %s theme with its own fonts",
    (theme) => {
      const html = render(sampleProfile, theme);
      expect(html).toContain(`data-theme="${theme}"`);
      expect(html).toContain(`f-${theme}`);
      expect(html).toContain("<header");
      expect(html).toContain('id="top"');
      expect(html).toContain("<footer");
      expect(html).toContain("Download résumé");
      expect(html).toContain("Save contact");
    },
  );

  it("applies the owner's colour, corner and spacing changes on top of the theme", () => {
    const plain = render(sampleProfile, "minimal");
    const changed = render(
      profileDataSchema.parse({
        ...sampleProfile,
        design: { colors: { bg: "#0b1f3a", ink: "#f5f5f0" }, corners: "soft", density: "compact" },
      }),
      "minimal",
    );
    expect(plain).toContain("--site-bg:#f7f8f6");
    expect(plain).toContain("--site-radius:0;");
    expect(changed).toContain("--site-bg:#0b1f3a");
    expect(changed).toContain("--site-radius:0.5rem");
    expect(changed).toContain("--site-section-y:2.5rem");
  });

  it("puts the sections in the owner's order", () => {
    const d = withSite(sampleProfile, [["skills"], ["experience"], ["projects"], ["contact"]]);
    expect(sectionOrder(render(d))).toEqual(["skills", "experience", "projects", "contact"]);
  });

  it("changes only the section whose layout changed", () => {
    const a = render(
      withSite(sampleProfile, [
        ["experience", "timeline"],
        ["skills", "tags"],
      ]),
    );
    const b = render(
      withSite(sampleProfile, [
        ["experience", "compact"],
        ["skills", "tags"],
      ]),
    );
    const section = (html: string, key: string) =>
      new RegExp(`<section id="${key}"[\\s\\S]*?</section>`).exec(html)![0];
    expect(section(a, "experience")).not.toBe(section(b, "experience"));
    expect(section(a, "skills")).toBe(section(b, "skills"));
    expect(a.replace(section(a, "experience"), "")).toBe(b.replace(section(b, "experience"), ""));
  });

  it("leaves out the sections a private link's view hides, keeping the order (AE5)", () => {
    const d = profileDataSchema.parse({
      ...withSite(sampleProfile, [["services"], ["projects"], ["experience"], ["contact"]]),
      views: { recruiter: { hidden: ["services"] }, client: { hidden: ["experience"] } },
    });
    expect(sectionOrder(render(d, "minimal", { view: "recruiter" }))).toEqual(["projects", "experience", "contact"]);
    expect(sectionOrder(render(d, "minimal", { view: "client" }))).toEqual(["services", "projects", "contact"]);
  });

  it("shows the recipient note on private links", () => {
    const html = renderToStaticMarkup(
      <Site theme="ledger" {...ctx(sampleProfile)} recipientNote="Shared with you privately." />,
    );
    expect(html).toContain("Shared with you privately.");
  });

  it("shows hero and experience but no projects section when there is no work yet (AE7)", () => {
    const d = profileDataSchema.parse({ ...sampleProfile, projects: [] });
    const html = render(d);
    expect(html).toContain('id="top"');
    expect(sectionOrder(html)).not.toContain("projects");
    expect(sectionOrder(html)).toContain("experience");
  });

  it("renders every section in every layout without failing", () => {
    for (const key of SECTION_KEYS) {
      for (const layout of SECTION_LAYOUTS[key]) {
        const html = render(withSite(stocked, [[key, layout]]), "studio", { showConfidential: true });
        expect(html, `${key} ${layout}`).toContain(`data-layout="${layout}"`);
      }
    }
  });
});

describe("site design", () => {
  const pics = profileDataSchema.parse({
    ...sampleProfile,
    projects: sampleProfile.projects.map((p, i) => ({ ...p, confidential: i === 0, imageKey: `u/picture0${i}.png` })),
  });
  const design = (data: ProfileData, site: object): ProfileData =>
    profileDataSchema.parse({ ...data, site: { ...data.site, ...site } });
  const hero = (html: string) => /<section id="top"[\s\S]*?<\/section>/.exec(html)![0];

  it.each(keysOf(HERO_LAYOUTS))("draws the %s introduction with the owner's name as the one main heading", (layout) => {
    const html = render(design(pics, { art: "stack", hero: { layout, image: "u/portrait0.png" } }));
    expect(hero(html)).toContain(`data-layout="${layout}"`);
    expect(html.match(/<h1/g)).toHaveLength(1);
    // Read without its markup: a design may set each word on its own.
    expect(/<h1[\s\S]*?<\/h1>/.exec(html)![0].replace(/<[^>]+>/g, "")).toContain("Ananya Rao");
    expect(hero(html)).toContain("Download résumé");
    expect(hero(html)).toContain("Save contact");
  });

  it("falls back to the plain introduction while the picture or project a design needs is missing", () => {
    const bare = profileDataSchema.parse({ ...sampleProfile, projects: [] });
    for (const layout of ["photo", "cover", "strip", "stage"])
      expect(hero(render(design(bare, { hero: { layout } })))).toContain('data-layout="standard"');
  });

  it("lights the sculpture for the page behind it: dark pictures under pale text, pale ones under dark", () => {
    const lit = (colors: object, surface = "plain") =>
      hero(
        render(
          profileDataSchema.parse({
            ...design(sampleProfile, { art: "fins", hero: { layout: "stage", surface } }),
            design: { colors },
          }),
        ),
      );
    const night = { bg: "#0e1f3d", ink: "#e8edf5", accent: "#f2c14e" };
    const day = { bg: "#ffffff", ink: "#111111", accent: "#0b3d91" };
    expect(lit(night)).toContain("/art/fins-dark-key-1600.webp");
    expect(lit(day)).toContain("/art/fins-pale-key-1600.webp");
    expect(lit(night, "invert")).toContain("/art/fins-pale-key-1600.webp");
  });

  it("gives a project without a picture a cover, and leaves one with a picture alone", () => {
    const covers = (html: string) => html.match(/data-part="cover"/g)?.length ?? 0;
    const two = profileDataSchema.parse({
      projects: [
        { id: "a", kind: "writeup", title: "Without" },
        { id: "b", kind: "writeup", title: "With", imageKey: "u/picture01.png" },
      ],
      site: { art: "cut", sections: [{ key: "projects", layout: "feature" }] },
    });
    expect(covers(render(two))).toBe(1);
    expect(covers(render(design(two, { art: "none" })))).toBe(0);
  });

  it("draws the career only from jobs the reader can see, and falls back without any", () => {
    const d = design(sampleProfile, { hero: { layout: "career" } });
    expect(hero(render(d))).toContain('data-part="career"');
    const undated = { ...d, experience: d.experience.map((e) => ({ ...e, start: "" })) };
    const hidden = { ...d, views: { recruiter: { hidden: ["experience"] } } };
    for (const data of [undated, hidden]) {
      const html = hero(render(profileDataSchema.parse(data)));
      expect(html).not.toContain('data-part="career"');
      expect(html).not.toContain("Northwind Pay");
      expect(html).toContain("Download résumé");
    }
  });

  it("never shows private or hidden work in the introduction", () => {
    for (const layout of ["cover", "strip"]) {
      const d = design(pics, { hero: { layout } });
      expect(hero(render(d))).not.toContain("u/picture00.png");
      expect(hero(render(d))).toContain("u/picture01.png");
      const hidden = profileDataSchema.parse({ ...d, views: { recruiter: { hidden: ["projects"] } } });
      expect(hero(render(hidden))).not.toContain("u/picture0");
    }
  });

  it.each(keysOf(HEADER_LAYOUTS))("draws the %s header with the page's sections in it", (layout) => {
    const html = render(design(sampleProfile, { header: { layout } }));
    const header = /<header[\s\S]*?<\/header>/.exec(html)![0];
    expect(header).toContain('href="#experience"');
    expect(header).toContain("Get in touch");
  });

  it.each(keysOf(FOOTER_LAYOUTS))("draws the %s footer with its date", (layout) => {
    const footer = /<footer[\s\S]*?<\/footer>/.exec(render(design(sampleProfile, { footer: { layout } })))![0];
    expect(footer).toContain("Last updated");
  });

  const sections = (patch: object[]) => design(sampleProfile, { sections: patch });
  const tag = (html: string, key: string) => new RegExp(`<section id="${key}"[^>]*>`).exec(html)![0];

  it("gives one section its own background and heading and leaves its neighbours alone", () => {
    const html = render(sections([{ key: "projects", surface: "invert", title: "Selected work" }, { key: "skills" }]));
    expect(tag(html, "projects")).toContain('data-surface="invert"');
    expect(tag(html, "skills")).toContain('data-surface="plain"');
    expect(html).toContain(">Selected work</h2>");
    expect(/<header[\s\S]*?<\/header>/.exec(html)![0]).toContain("Selected work");
  });

  it("drops the thin line where the background already changes, and keeps a heavy one", () => {
    const html = render(
      sections([
        { key: "projects" },
        { key: "skills", surface: "tint" },
        { key: "experience", surface: "accent", divider: "heavy" },
      ]),
    );
    expect(tag(html, "projects")).toContain('data-divider="line"');
    expect(tag(html, "skills")).toContain('data-divider="none"');
    expect(tag(html, "experience")).toContain('data-divider="heavy"');
  });

  it("stays plain until an image background has its image", () => {
    expect(tag(render(sections([{ key: "skills", surface: "image" }])), "skills")).toContain('data-surface="plain"');
    const html = render(sections([{ key: "skills", surface: "image", image: "u/backdrop0.png" }]));
    expect(tag(html, "skills")).toContain('data-surface="image"');
    expect(html).toContain("/media/u/backdrop0.png");
  });

  it("colours the card's caption for the background it sits on", () => {
    const caption = (surface: string) =>
      /data-part="card" style="color:(#[0-9a-f]{6})"/.exec(
        render(design(withSite(sampleProfile, [["contact", "card"]]), { sections: [{ key: "contact", surface }] })),
      )![1];
    expect(caption("invert")).not.toBe(caption("plain"));
  });
});

describe("widgets", () => {
  it.each(SECTION_LAYOUTS.gallery)("links each %s gallery picture to its full file, with its caption", (layout) => {
    const html = render(withSite(stocked, [["gallery", layout]]));
    expect(html).toContain('href="/media/u/gallery00.png"');
    expect(html).toContain('aria-label="Open picture 1 of 2: Launch day"');
    expect(html).toContain('aria-label="Open picture 2 of 2"');
    expect(html).not.toContain("Never uploaded");
  });

  it("shows only the before-and-after pairs that have both pictures", () => {
    for (const layout of SECTION_LAYOUTS.compare) {
      const html = render(withSite(stocked, [["compare", layout]]));
      expect(html).toContain('alt="Before: Checkout"');
      expect(html).toContain('alt="After: Checkout"');
      expect(html).not.toContain("Half done");
    }
  });

  it("gives the before-and-after slider a keyboard control, starting with half of each showing", () => {
    const html = render(withSite(stocked, [["compare", "slider"]]));
    expect(html).toMatch(/<input[^>]*type="range"[^>]*aria-label="Compare Before and After: Checkout"/);
    expect(html).toContain("inset(0 50% 0 0)");
  });

  it("sends readers to the owner's booking page and says where that is", () => {
    for (const layout of SECTION_LAYOUTS.booking) {
      const html = render(withSite(stocked, [["booking", layout]]));
      expect(html).toContain('href="https://cal.com/ananya"');
      expect(html).toContain("Opens cal.com");
      expect(html).toContain("30 minutes");
    }
  });

  it.each(["javascript:alert(1)", "data:text/html,x", "not a link", "calendly", ""])(
    "keeps the booking section off the page for %j",
    (url) => {
      const html = render(withSite(profileDataSchema.parse({ ...stocked, booking: { url } }), [["booking"]]));
      expect(sectionOrder(html)).toEqual([]);
      expect(html).not.toContain("javascript:");
    },
  );

  it("links a video to where it is hosted and loads nothing from there", () => {
    for (const layout of SECTION_LAYOUTS.video) {
      const html = render(withSite(stocked, [["video", layout]]));
      expect(html).toContain('href="https://youtu.be/abc"');
      expect(html).toContain("Watch on YouTube, 2:40");
      expect(html).not.toMatch(/<iframe|<video|src="https:/);
      expect(html).not.toContain("Bad address");
      expect(html).not.toContain("javascript:");
    }
  });

  it("shows a company by its logo, or by name when it has none", () => {
    for (const layout of ["tiles", "row"]) {
      const html = render(withSite(stocked, [["logos", layout]]));
      expect(html).toContain('alt="Acme"');
      expect(html).toContain('href="https://acme.example/"');
      expect(html).toContain("Globex");
      expect(html).not.toContain("javascript:");
    }
    const names = render(withSite(stocked, [["logos", "names"]]));
    expect(names).toContain("Acme");
    expect(names).not.toContain("u/logo00000.png");
  });

  it("shows only questions that have an answer, readable without a script", () => {
    for (const layout of SECTION_LAYOUTS.faq) {
      const html = render(withSite(stocked, [["faq", layout]]));
      expect(html).toContain("In four weeks.");
      expect(html).not.toContain("Not answered yet");
    }
    expect(render(withSite(stocked, [["faq", "accordion"]]))).toContain("<details");
  });

  it("says what the owner is working on and since when", () => {
    for (const layout of SECTION_LAYOUTS.now) {
      const html = render(withSite(stocked, [["now", layout]]));
      expect(html).toContain("Refunds for small shops");
      expect(html).toContain("Since March 2026");
    }
  });

  it("prints counting numbers as the owner wrote them, so they are right without a script", () => {
    const html = render(withSite(sampleProfile, [["highlights", "counter"]]));
    for (const h of sampleProfile.highlights) expect(html).toContain(`>${h.value}</span>`);
  });

  it("leaves a widget with nothing in it off the page", () => {
    const html = render(withSite(sampleProfile, [...WIDGET_KEYS.map((k) => [k] as [string]), ["contact"]]));
    expect(sectionOrder(html)).toEqual(["contact"]);
  });
});

describe("project tiles", () => {
  const project = (p: object) =>
    profileDataSchema.parse({ projects: [{ id: "p", title: "Checkout", ...p }] }).projects[0]!;

  it("shows the owner's upload over the captured screenshot (AE3)", () => {
    const p = project({
      kind: "site",
      link: "https://x.example",
      shotKey: "u/shotshot00.png",
      imageKey: "u/mineminee0.png",
    });
    expect(tileImage(p)).toMatchObject({ source: "upload", src: expect.stringContaining("u/mineminee0.png") });
  });

  it("shows the screenshot of a live site when there is no upload", () => {
    const p = project({ kind: "site", link: "https://x.example", shotKey: "u/shotshot00.png" });
    expect(tileImage(p)).toMatchObject({ source: "screenshot" });
  });

  it("no longer shows an image address pasted before uploads existed (the policy blocks other hosts)", () => {
    expect(tileImage(project({ imageUrl: "https://img.example/a.png" }))).toBeNull();
    expect(
      render(
        withSite({ ...sampleProfile, projects: [project({ imageUrl: "https://img.example/a.png" })] }, [["projects"]]),
      ),
    ).not.toContain("img.example");
  });

  it("draws a repository's description and languages on its title panel", () => {
    const d = withSite(
      profileDataSchema.parse({
        projects: [
          {
            id: "r",
            kind: "repo",
            title: "Ledger voice parser",
            link: "https://github.com/example/ledger-voice",
            repo: { description: "Spoken amounts to ledger entries.", languages: ["TypeScript", "Kotlin"] },
          },
        ],
      }),
      [["projects", "grid"]],
    );
    const html = render(d);
    expect(html).toContain("Spoken amounts to ledger entries.");
    expect(html).toContain("Kotlin");
    expect(html).toContain("View on GitHub");
  });

  it("shows a confidential write-up's story only on links that allow it", () => {
    const d = withSite(
      profileDataSchema.parse({
        projects: [
          {
            id: "w",
            kind: "writeup",
            title: "Bank migration",
            problem: "Old core",
            work: "Moved it",
            outcome: "No downtime",
            confidential: true,
          },
        ],
      }),
      [["projects", "stack"]],
    );
    expect(render(d)).not.toContain("Bank migration");
    const shared = render(d, "minimal", { showConfidential: true });
    for (const t of ["Bank migration", "Old core", "Moved it", "No downtime"]) expect(shared).toContain(t);
  });

  it("lets readers open the whole case study in every layout, once each part, without a script", () => {
    const long = (word: string) => `${word} ${"detail ".repeat(40)}end-${word}`;
    const study = { id: "p1", kind: "writeup", title: "Checkout", images: ["u/extra0000.png"] };
    const story = { problem: long("problem"), work: long("work"), outcome: long("outcome") };
    for (const layout of SECTION_LAYOUTS.projects) {
      const html = render(
        profileDataSchema.parse({
          projects: [{ ...study, ...story }],
          site: { sections: [{ key: "projects", layout }] },
        }),
      );
      for (const part of ["problem", "work", "outcome"]) expect(html.split(`end-${part}`), layout).toHaveLength(2);
      expect(html, layout).toContain("extra0000.png");
      // Either all of it is there to read, or there is a way to open the rest.
      if (html.includes("line-clamp")) expect(html, layout).toContain("Read the case study");
    }
  });

  it("offers nothing to open when a project has only the one line", () => {
    const data = profileDataSchema.parse({ projects: [{ id: "p1", title: "Checkout", outcome: "Faster." }] });
    expect(render(data)).not.toContain("Read the case study");
  });

  it("shows a confidential write-up's extra images only on links that allow it (R16)", () => {
    const d = withSite(
      profileDataSchema.parse({
        projects: [
          {
            id: "w",
            kind: "writeup",
            title: "Bank migration",
            work: "Moved it",
            confidential: true,
            images: ["u/screenone01.png", "u/screentwo02.png"],
          },
        ],
      }),
      [["projects", "stack"]],
    );
    expect(render(d)).not.toContain("screenone01");
    const shared = render(d, "minimal", { showConfidential: true });
    expect(shared).toContain("/media/u/screenone01.png");
    expect(shared).toContain("/media/u/screentwo02.png");
  });

  it("renders a writing item with no captured image as a readable card", () => {
    const d = withSite(
      profileDataSchema.parse({ writing: [{ id: "w", url: "https://blog.example/post", title: "On ledgers" }] }),
      [["writing", "cards"]],
    );
    const html = render(d);
    expect(html).toContain("On ledgers");
    expect(html).toContain('href="https://blog.example/post"');
  });

  describe("containment and hooks", () => {
    const bare = withSite(
      sampleProfile,
      SECTION_KEYS.map((k) => [k] as [string]),
    );
    const everything = profileDataSchema.parse({
      ...bare,
      site: { ...bare.site, art: "stack", hero: { layout: "stage" } },
    });

    it.each(SITE_HOOKS.selectors.filter((h) => h.selector !== ":scope").map((h) => h.selector))(
      "renders markup for the hook %s",
      (selector) => {
        const [, attr, value] = /^\[([a-z-]+)="([a-z]+)"\]$/.exec(selector)!;
        expect(render(everything)).toContain(`${attr}="${value}"`);
      },
    );

    it("keeps the recipient note outside the owner's scope but inside the themed wrapper", () => {
      const html = renderToStaticMarkup(
        <Site theme="minimal" {...ctx(sampleProfile)} recipientNote="Sent privately to Acme." />,
      );
      const note = html.indexOf("Sent privately to Acme.");
      const wrapper = html.indexOf("--site-rule");
      const root = html.indexOf("data-site-root");
      expect(wrapper).toBeGreaterThan(-1);
      expect(wrapper).toBeLessThan(note);
      expect(note).toBeLessThan(root);
    });

    it("puts the base colours and fonts on the scope root, not the page wrapper", () => {
      const html = render(sampleProfile);
      const root = /<div data-site-root[^>]*class="([^"]*)"/.exec(html)![1]!;
      expect(root).toContain("text-(--site-ink)");
      expect(root).toContain("font-(family-name:--site-body)");
      const wrapper = /<div data-theme="minimal"[^>]*class="([^"]*)"/.exec(html)![1]!;
      expect(wrapper).not.toContain("text-(--site-ink)");
    });

    it("renders the business card inside its own part, reading no site variables (AE6)", () => {
      const html = render(withSite(sampleProfile, [["contact", "card"]]));
      const start = html.indexOf('data-part="card"');
      expect(start).toBeGreaterThan(-1);
      // The card part ends where the contact links beside it begin.
      const card = html.slice(start, html.indexOf('<div class="flex flex-col gap-6">', start));
      expect(card).toContain("Tap or swipe the card");
      expect(card).not.toContain("--site-");
    });

    it("still reads section order after the new attributes", () => {
      expect(sectionOrder(render(withSite(sampleProfile, [["skills"], ["projects"]])))).toEqual(["skills", "projects"]);
    });
  });

  describe("owner CSS", () => {
    it("renders it inside the owner layer and scope", () => {
      const html = renderToStaticMarkup(
        <Site theme="minimal" {...ctx(sampleProfile)} ownerCss={"a {\n  color: red;\n}"} />,
      );
      expect(html).toContain(
        '<style data-owner-css="">@layer owner { @scope ([data-site-root]) to ([data-part="card"]) {',
      );
      expect(html).toContain("color: red");
    });

    it("can never close its style element, even if unsanitised text reached it", () => {
      const html = renderToStaticMarkup(
        <Site
          theme="minimal"
          {...ctx(sampleProfile)}
          ownerCss={'a::after { content: "</style><script>x()</script>" }'}
        />,
      );
      expect(html).not.toContain("</style><script>");
    });

    it("renders no owner style without CSS", () => {
      expect(render(sampleProfile)).not.toContain("data-owner-css");
    });

    it("shows a notice with the styled address when viewed without custom CSS (AE5)", () => {
      const html = renderToStaticMarkup(
        <Site theme="minimal" {...ctx(sampleProfile)} cssOffHref="/ananya?view=client" />,
      );
      expect(html).toContain("Showing without this owner&#x27;s custom styling");
      expect(html).toContain('href="/ananya?view=client"');
      expect(html.indexOf("custom styling")).toBeLessThan(html.indexOf("data-site-root"));
    });
  });
});

describe("one part by itself, for the library", () => {
  const only = (part: Parameters<typeof Site>[0]["only"]) =>
    renderToStaticMarkup(<Site theme="minimal" {...ctx(stocked)} only={part} />).match(/data-section="[^"]+"/g);

  it("draws that part and nothing else", () => {
    expect(only("hero")).toEqual(['data-section="hero"']);
    expect(only("footer")).toEqual(['data-section="footer"']);
    expect(only("projects")).toEqual(['data-section="projects"']);
  });

  it("keeps the introduction under a header, which has nothing to sit on otherwise", () => {
    expect(only("header")).toEqual(['data-section="header"', 'data-section="hero"']);
  });
});
