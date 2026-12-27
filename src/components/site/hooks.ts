/**
 * The stable hooks owner CSS can target. Corpfolio keeps these working across updates; anything else in the
 * site's markup may change. The editor's hooks list renders from here, and a test checks each selector
 * matches the rendered site.
 */
export const SITE_HOOKS = {
  selectors: [
    { selector: ":scope", matches: "Your whole site. Set the variables below here." },
    { selector: '[data-section="header"]', matches: "The bar at the top with your name" },
    { selector: '[data-section="hero"]', matches: "Your name, headline and buttons" },
    { selector: '[data-section="projects"]', matches: "A section, by its key: projects, experience, contact…" },
    { selector: '[data-layout="grid"]', matches: "A section by its chosen layout" },
    {
      selector: '[data-surface="plain"]',
      matches: "A section by its background: plain, tint, invert, accent, image or art",
    },
    { selector: '[data-part="content"]', matches: "What is inside a section, without its heading" },
    { selector: '[data-section="footer"]', matches: "The footer" },
    { selector: '[data-part="heading"]', matches: "Section headings" },
    { selector: '[data-part="tile"]', matches: "Project tiles" },
    { selector: '[data-part="cover"]', matches: "Covers of projects with no picture, on a site with a sculpture" },
    { selector: '[data-part="art"]', matches: "The sculpture, where the site shows one" },
    { selector: '[data-part="button"]', matches: "Buttons" },
    { selector: '[data-part="tag"]', matches: "Tags and languages" },
  ],
  variables: [
    { name: "--site-bg", meaning: "Page background" },
    { name: "--site-ink", meaning: "Text colour" },
    { name: "--site-muted", meaning: "Secondary text" },
    { name: "--site-rule", meaning: "Lines and borders" },
    { name: "--site-surface", meaning: "Tile and card backgrounds" },
    { name: "--site-accent", meaning: "Main button colour" },
    { name: "--site-on-accent", meaning: "Text on the main button" },
    { name: "--site-link", meaning: "Link colour" },
    { name: "--site-display", meaning: "Heading font" },
    { name: "--site-body", meaning: "Body font" },
    { name: "--site-display-weight", meaning: "Heading weight" },
    { name: "--site-radius", meaning: "Corner rounding" },
    { name: "--site-section-y", meaning: "Space above and below each section" },
    { name: "--site-heading-gap", meaning: "Space under section headings" },
    { name: "--site-max", meaning: "Page width" },
  ],
} as const;
