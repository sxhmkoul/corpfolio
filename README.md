# Corpfolio

For people with real work and no website. Import a résumé, add two or three things you made, and get the same day:

- a portfolio site at a short link (`/your-name`), built from sections you can reorder, hide and restyle, in one of three themes. Live sites show as screenshots, GitHub repositories with their description and languages, and private work as a write-up;
- your business card as the link's preview image in WhatsApp, LinkedIn and Slack, and as a QR code that opens the same link;
- a free PDF résumé generated from the same data, plus a "Save contact" vCard;
- private links per recruiter or client, with open tracking, expiry and an off switch. They can show confidential (NDA) work to that one reader;
- an address that keeps working: change it and the old one forwards to the new one forever.

Why it's built this way: see `reports/Portfolio sharing pain points and competitors.md` (research) and `docs/SPEC.md` (product spec).

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no Supabase keys, the app runs in **local mode**: one built-in account, data saved to `.data/db.json` (or `$CORPFOLIO_DATA_DIR/db.json`). A production build refuses to start in local mode unless `CORPFOLIO_LOCAL_MODE=1` is set, so a deploy with missing keys fails loudly instead of writing to disk.

New profiles start **unpublished**. Sign in, choose your link, import a PDF (or skip; the step shows only when an import key is set), add your work (or skip), then press Publish in the editor (`/app/profile`).

### Outside services

Each one is optional; the app runs without any of them.

| Variable                  | What it turns on                                                                                                                                                                         | Without it                                                                        |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `GEMINI_API_KEY`          | Résumé and LinkedIn PDF import, read by Google's Gemini (up to 10 a day per account). The key's Google project must have billing on: the free tier's terms rule out personal information | Claude reads them, if its key is set                                              |
| `GEMINI_MODEL`            | Another Gemini model for the import                                                                                                                                                      | `gemini-3.5-flash-lite`                                                           |
| `ANTHROPIC_API_KEY`       | The same import, read by Claude                                                                                                                                                          | With neither key, the setup says import isn't set up and goes on to the next step |
| `MICROLINK_API_KEY`       | Microlink's paid plan for screenshots and link previews                                                                                                                                  | Microlink's free tier, about 25 captures a day                                    |
| `GITHUB_TOKEN`            | 5,000 repository lookups an hour                                                                                                                                                         | GitHub's anonymous limit, 60 an hour                                              |
| `CORPFOLIO_FAKE_SERVICES` | `1` returns fixed captures and imports with no network (tests use this)                                                                                                                  | Real calls                                                                        |
| `CORPFOLIO_CUSTOM_CSS`    | `off` stops every site serving its owner's custom CSS (the saved text is kept)                                                                                                           | Custom CSS is served                                                              |

Corpfolio never fetches owners' links from its own server: Microlink and GitHub do, so a pasted address can't reach the server's private network. PDFs are sent to the AI service whose key is set, which the setup page names, and are never stored.

## Scripts

| Command             | What it does                                                                                                                             |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`       | Dev server.                                                                                                                              |
| `npm run build`     | Production build.                                                                                                                        |
| `npm run lint`      | ESLint.                                                                                                                                  |
| `npm run typecheck` | Generates route types, then `tsc --noEmit`.                                                                                              |
| `npm run format`    | Prettier (with the Tailwind class sorter). `format:check` in CI.                                                                         |
| `npm test`          | Vitest unit tests (`src/**/*.test.ts`).                                                                                                  |
| `npm run test:e2e`  | Playwright against a production build in local mode, desktop + Pixel 7. Run `npm run build` and `npx playwright install chromium` first. |
| `npm run check`     | Everything above except e2e.                                                                                                             |

CI (`.github/workflows/ci.yml`) runs all of it, e2e included, on every push and pull request.

## Customising a site

Design comes first in the editor. **Look** changes the whole site: ready-made or own colours, a sculpture, a font pairing, and the starter theme (Minimal, Studio or Ledger) with its corners, spacing and heading weight. **Page layout** holds each part of the page; a contrast check flags hard-to-read colours but never blocks a save. An **Advanced: custom CSS** panel lets people who write CSS go further.

Each part of the page also has its own design: eight introductions, four headers, three footers, and for every section its layout, heading, background, width, spacing, divider and movement on scroll. The choices live in `src/lib/profile/site-options.ts`; their keys are stored in profiles, so add new ones freely but never rename one. Movement never runs for readers who ask for reduced motion, and the page is complete without JavaScript.

Seven sections are widgets: gallery, before and after, video, logos, working on now, questions and answers, and a booking link. A widget is an ordinary section, so it gets order, design and views like any other. To add one, add its key to `SECTION_KEYS` and `WIDGET_KEYS` and the type checker lists most of what else it needs; pictures it stores must also be returned by `mediaKeysIn`, or they are deleted a day later. Videos and the booking link only ever link out: no outside code or frames load on a site. Pictures are scaled down in the browser before upload (`src/lib/client/image.ts`), which also drops the location details cameras add to photos.

The editor's preview is a place to work, too. A click on a part of the page opens its settings, **Add here** puts a section or widget between two others, and the rows in **Page layout** are dragged into order; each of these can be undone. The preview is the owner's page in a frame: `src/app/preview/edit-layer.tsx` draws the controls over it (only for `/preview?edit=1`, never on a public page), and the two sides talk through the checked messages in `src/app/preview/preview-message.ts`.

A new site starts with the Monument look (`firstSite` in `src/lib/profile/looks.ts`): the owner's name across a sculpture, in colours, fonts and a sculpture that depend on the owner, so two new sites rarely match. While a section on it is empty, the editor's preview fills it with labelled sample content; readers never see it. **Try another look** makes a new look with an Undo. A look changes only design: words, pictures, section order and hidden sections stay.

The sculptures in `public/art` are our own renders, stored as light alone: one grey picture for each of two lamps, for dark pages and for pale ones. The browser colours the lamps with the owner's text and accent colours (`src/components/site/artwork.tsx`, blending in `site.css`), so one sculpture looks different on every site. To add one, describe it in `scripts/art/scenes.mjs`, run `render.mjs` then `export.mjs`, and add its key to `ARTWORKS`.

The Measured look draws the owner's career to scale. `src/lib/profile/career.ts` reads job dates as people type them ("Mar 2021", "03/2021", "2021", "present"), leaves out a job it can't place, and finds the figure a project's result leads with. `career-line.tsx` is the introduction: plain markup and CSS first, then a canvas and a line the reader can move. Its other designs (the header that follows, projects step by step, jobs to scale, the large address) can each be used in any look; their CSS is in `measured.css`.

A sculpture can also move as the page is scrolled; so far the stack does. Its poses are a function in `MOVES` (`scenes.mjs`), `move.mjs` renders 48 of them, `pack.mjs` puts them in one file per tone and size, and its key goes in `MOVING` (`artwork.tsx`). `stage-moves.tsx` loads the file after the page and draws the pose for the reader's place over the still picture. Readers who ask for less motion or less data only ever get the still one.

**Library** (`/app/library`) shows every look, and every design of every section and widget, live on the owner's own site. Choosing one saves it at once, with an Undo. A look added to `RECIPES` or a layout added to `SECTION_LAYOUTS` appears there by itself. The browser only sends the name of a choice; the server makes the look again from the stored profile. Where an owner has no content yet, a design is shown on sample content (`src/lib/profile/library.ts`, pictures in `public/samples`), which is never saved to their site.

Owner CSS is checked on the server when saved (`src/lib/custom-css/sanitise.ts`): it keeps ordinary style rules and `@media`, `@supports`, `@container` and `@starting-style`, drops everything else, and allows `url()` only for the owner's own uploaded images. What it drops is listed in the editor with a reason. It is served in its own cascade layer, scoped to the site and stopping at the business card, so it can't reach the app, the editor, other owners' pages or the card. No owner HTML or JavaScript is ever accepted.

The site's Content-Security-Policy (`src/lib/security-policy.ts`) backs the filter: pages load images, fonts and styles only from Corpfolio, plus the Supabase public media bucket when `NEXT_PUBLIC_SUPABASE_URL` is set. Any page can be viewed without owner CSS by adding `?css=off`. The stable names owner CSS can rely on are in `src/components/site/hooks.ts`.

## Design

`DESIGN.md` is the design system (tokens, components, rules); `PRODUCT.md` is the UX spec. Tokens live in `src/app/globals.css`. App chrome uses only those tokens and the shadcn/ui components in `src/components/ui`; the public site's three themes set their own colours and fonts in `src/components/site/themes.ts`.

## Real accounts (Supabase)

1. Create a Supabase project.
2. Run every file in `supabase/migrations/`, oldest first, in the SQL editor (or `supabase db push`). They create the tables, the old-address history, the import log and a public-read `media` storage bucket for screenshots and uploaded images (PNG, JPEG or WebP, up to 5 MB). In local mode the same images go to `.data/uploads/`.
3. In Authentication, enable email sign-in, set the Site URL to your production address, and add `http://localhost:3000/auth/callback**` and your production `/auth/callback**` address to the redirect allow list. For Google sign-in, enable that provider too and set `CORPFOLIO_GOOGLE_SIGN_IN=on`. Supabase's built-in email only reaches members of your own Supabase team, two an hour: add an email service (custom SMTP) before inviting anyone.
4. Copy `.env.example` to `.env.local` and fill in the URL, publishable key and secret key.

`vercel.json` runs the server in Mumbai (`bom1`). Change it if your database is in another region: every page reads from it.

All database access goes through the server with the secret key. The tables have RLS on with no policies, so the browser key can't read them.

## Layout

| Path                        | What it is                                                               |
| --------------------------- | ------------------------------------------------------------------------ |
| `src/lib/profile/schema.ts` | The profile document (Zod). Everything else is generated from it.        |
| `src/lib/profile/views.ts`  | Recruiter / client views, confidential filtering, phone hiding.          |
| `src/lib/store/`            | Storage: Supabase, or the local JSON file.                               |
| `src/components/site/`      | The public site: themes, and each section with its layouts.              |
| `src/lib/capture/`          | Screenshots (Microlink) and repository details (GitHub).                 |
| `src/lib/import/`           | PDF import: Gemini or Claude extraction, then filling only empty fields. |
| `src/lib/og/`               | The business card drawn as the link-preview image.                       |
| `src/lib/pdf/resume.tsx`    | The ATS-friendly PDF.                                                    |
| `src/app/[username]/`       | Public page, PDF, vCard, link-preview image, private links.              |
| `src/app/app/`              | Signed-in area: setup, editor, private links, card, settings.            |
| `archive/angular-v0/`       | The earlier Angular attempt, kept for reference.                         |
