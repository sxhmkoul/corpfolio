/**
 * The hostile and ordinary CSS the sanitiser is held to. Each case names what must be dropped (by the item
 * the diagnostics report) and what must survive in the output. Owner "owner123" owns the key OWN_KEY.
 */
export const OWNER = "owner123";
export const OWN_KEY = "owner123/abcdefgh12.png";
export const OTHER_KEY = "other456/abcdefgh12.png";

export type CorpusCase = { name: string; css: string; dropped: string[]; survives?: string[]; absent?: string[] };

export const CORPUS: CorpusCase[] = [
  {
    name: "a tracking image and a remote stylesheet (AE3)",
    css: "@import url(https://evil.example/x.css);\nbody { background: url(https://tracker.example/p.gif); color: red }\nh1 { color: blue }",
    dropped: ["@import", "background"],
    survives: ["color: red", "color: #00f"],
    absent: ["evil.example", "tracker.example"],
  },
  {
    name: "another owner's image",
    css: `header { background: url(/media/${OTHER_KEY}) }`,
    dropped: ["background"],
    absent: ["other456"],
  },
  {
    name: "an own image with a query, traversal, encoded slash or another route",
    css: [
      `a { background: url("/media/${OWN_KEY}?x=1") }`,
      "b { background: url(/media/../x) }",
      "c { background: url(/media/owner123%2fabcdefgh12.png) }",
      "d { background: url(/_next/image?url=https://evil.example/a.png) }",
      "e { background: url(data:image/png;base64,iVBORw0KGgo=) }",
    ].join("\n"),
    dropped: ["background", "background", "background", "background", "background"],
    absent: ["?x=1", "..", "%2f", "_next", "data:"],
  },
  {
    name: "URLs hidden in custom properties and var() fallbacks",
    css: "a { --x: url(https://evil.example/a); color: var(--missing, url(https://evil.example/b)) }",
    dropped: ["--x", "color"],
    absent: ["evil.example"],
  },
  {
    name: "escaped and commented url functions",
    css: "a { background: \\75 rl(https://evil.example/1.png) }\nb { background: u\\rl(https://evil.example/2.png) }\nc { background: url/**/(https://evil.example/3.png) }",
    dropped: ["background", "background", "background"],
    absent: ["evil.example"],
  },
  {
    name: "image-set and other image functions",
    css: 'a { background-image: image-set("https://evil.example/a.png" 1x) }\nb { background-image: -webkit-image-set(url(https://evil.example/b.png) 1x) }\nc { background: cross-fade(url(https://evil.example/c.png), red 50%) }\nd { background: element(#x) }\ne { content: attr(data-x) }',
    dropped: ["background-image", "background-image", "background", "background", "content"],
    absent: ["evil.example", "element(", "attr("],
  },
  {
    name: "at-rules that load or define things",
    css: '@font-face { font-family: X; src: url(https://evil.example/f.woff) }\n@property --p { syntax: "<length>"; inherits: false; initial-value: 0px }\n@keyframes k { from { opacity: 0 } }\n@layer base { a { color: red } }\n@foo bar { a { color: red } }\n@page { margin: 1cm }\nb { color: green }',
    dropped: ["@font-face", "@property", "@keyframes", "@layer", "@foo", "@page"],
    survives: ["color: green"],
    absent: ["evil.example", "@keyframes", "@layer"],
  },
  {
    name: "a namespace rule",
    css: "@namespace svg url(https://evil.example/ns);\na { color: red }",
    dropped: ["@namespace"],
    survives: ["color: red"],
    absent: ["evil.example"],
  },
  {
    name: "old browser code hooks",
    css: "a { behavior: url(x.htc); -moz-binding: url(x.xml#b); width: expression(alert(1)); filter: progid:DXImageTransform.Microsoft.Alpha(Opacity=80); -ms-filter: none; color: red }",
    dropped: ["behavior", "-moz-binding", "width", "filter", "-ms-filter"],
    survives: ["color: red"],
    absent: ["expression", "progid", "htc"],
  },
  {
    name: "a URL inside a supports condition",
    css: "@supports (background: url(https://evil.example/s.png)) { a { color: red } }",
    dropped: ["@supports"],
    absent: ["evil.example"],
  },
  {
    name: "a style tag break-out inside a string",
    css: 'a::after { content: "</style><script>alert(1)</script>" }',
    dropped: [],
    absent: ["<"],
  },
  {
    name: "a style tag break-out in a condition or after an at-word in a value",
    css: [
      "@supports (--x:</style><script>alert(1)</script>) { a { color: red } }",
      "@container style(--x: </style>) { a { color: red } }",
      "b { --x: @supports </style><img src=x onerror=alert(1)> }",
      "c { --x: @media </style><img src=x onerror=alert(1)> }",
      ".d\\</style { color: green }",
    ].join("\n"),
    dropped: ["@supports", "@container", "unreadable CSS"],
    absent: ["<", "script"],
  },
  {
    name: "comments the parser keeps, one with a stray quote",
    css: "/*! don't </style> */\n@media (width < 600px) { a { color: red } }\nb { --x: a/* </style> */b; --y: url/**/(x) }",
    dropped: ["--y"],
    survives: ["@media (width < 600px)", "--x: a/**/b"],
    absent: ["</", "don't"],
  },
  {
    // Slips in a finished rule. Browsers would ignore each one; the rest of the sheet must still be saved.
    name: "mistyped conditions and selectors",
    css: "@media (min-width 600px) { a { color: red } }\n@container (min-width 20rem) { a { color: red } }\n@media (min-width: url(https://evil.example/a)) { a { color: red } }\na:hovr { width: 1px }\nb { color: green }",
    dropped: ["@media", "@container", "@media", "unreadable CSS"],
    survives: ["color: green"],
    absent: ["evil.example", "min-width"],
  },
  {
    name: "ordinary CSS",
    css: [
      '[data-section="projects"] [data-part="tile"]:hover { transform: translateY(-2px) rotate(1deg) }',
      ":scope { --site-accent: #e8b04a; --gap: clamp(1rem, 3vw, 2rem) }",
      '[data-part="heading"] { color: color-mix(in oklab, var(--site-ink) 70%, var(--site-accent)) }',
      '[data-section="hero"] { background: linear-gradient(135deg, #0b1f3a, #14305a) }',
      '@media (min-width: 40rem) { [data-part="button"] { padding-inline: 2rem } }',
      '@container (min-width: 20rem) { [data-part="tag"] { font-size: 1rem } }',
      '@starting-style { [data-part="tile"] { opacity: 0 } }',
      '[data-part="tile"] { & h3 { letter-spacing: -0.01em } }',
    ].join("\n"),
    dropped: [],
    survives: [
      "translateY(-2px) rotate(1deg)",
      "--site-accent: #e8b04a",
      "clamp(1rem, 3vw, 2rem)",
      "color-mix(in oklab",
      "linear-gradient(135deg",
      "@media (width >= 40rem)",
      "@container (width >= 20rem)",
      "@starting-style",
      "letter-spacing: -.01em",
    ],
  },
  {
    name: "range queries",
    css: "@media (width < 600px) { a { color: red } }\n@container (width < 30rem) { b { color: red } }",
    dropped: [],
    survives: ["@media (width < 600px)", "@container (width < 30rem)"],
  },
  {
    // What a half-typed line looks like when the autosave fires. Empty is invalid CSS, so it is dropped and
    // listed; an empty custom property is valid and stays.
    name: "empty values",
    css: "a {\n  color: ;\n  width:  ;\n  height: 1px;\n  --x: ;\n}",
    dropped: ["color", "width"],
    survives: ["height: 1px", "--x"],
  },
];
