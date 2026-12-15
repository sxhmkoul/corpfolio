import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { sampleProfile } from "@/lib/profile/sample";
import {
  SECTION_KEYS,
  SECTION_LAYOUTS,
  profileDataSchema,
  type ProfileData,
  type TemplateKey,
} from "@/lib/profile/schema";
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
        const html = render(withSite(sampleProfile, [[key, layout]]), "studio", { showConfidential: true });
        expect(html, `${key} ${layout}`).toContain(`data-layout="${layout}"`);
      }
    }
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
    const everything = withSite(
      sampleProfile,
      SECTION_KEYS.map((k) => [k] as [string]),
    );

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
