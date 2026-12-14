# Corpfolio

One profile for job seekers and freelancers. Fill it in once and get:

- a page at a short link (`/your-name`), in one of three templates;
- a free PDF résumé generated from the same data;
- a business card: a QR code that opens your page in any phone browser, plus a "Save contact" vCard;
- private links per recruiter or client, with open tracking, expiry and an off switch. They can show confidential (NDA) work to that one reader.

Why it's built this way: see `reports/Portfolio sharing pain points and competitors.md` (research) and `docs/SPEC.md` (product spec).

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no Supabase keys, the app runs in **local mode**: one built-in account, data saved to `.data/db.json` (or `$CORPFOLIO_DATA_DIR/db.json`). A production build refuses to start in local mode unless `CORPFOLIO_LOCAL_MODE=1` is set, so a deploy with missing keys fails loudly instead of writing to disk.

New profiles start **unpublished**. Sign in, fill the setup checklist in the editor (`/app/profile`) and press Publish.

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

## Design

`DESIGN.md` is the design system (tokens, components, rules); `PRODUCT.md` is the UX spec. Tokens live in `src/app/globals.css`. App chrome uses only those tokens and the shadcn/ui components in `src/components/ui`; the three public templates keep their own palettes.

## Real accounts (Supabase)

1. Create a Supabase project.
2. Run `supabase/migrations/20261213000000_init.sql` in the SQL editor (or `supabase db push`).
3. In Authentication, enable email sign-in and (optionally) Google, and add `http://localhost:3000/auth/callback` and your production `/auth/callback` URL to the redirect allow list.
4. Copy `.env.example` to `.env.local` and fill in the URL, publishable key and secret key.

All database access goes through the server with the secret key. The tables have RLS on with no policies, so the browser key can't read them.

## Layout

| Path                        | What it is                                                        |
| --------------------------- | ----------------------------------------------------------------- |
| `src/lib/profile/schema.ts` | The profile document (Zod). Everything else is generated from it. |
| `src/lib/profile/views.ts`  | Recruiter / client views, confidential filtering, phone hiding.   |
| `src/lib/store/`            | Storage: Supabase, or the local JSON file.                        |
| `src/components/templates/` | Minimal, Studio and Ledger templates.                             |
| `src/lib/pdf/resume.tsx`    | The ATS-friendly PDF.                                             |
| `src/app/[username]/`       | Public page, PDF, vCard, link-preview image, private links.       |
| `src/app/app/`              | Signed-in area: editor, private links, card, settings.            |
| `archive/angular-v0/`       | The earlier Angular attempt, kept for reference.                  |
