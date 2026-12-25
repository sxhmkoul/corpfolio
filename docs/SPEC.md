# Corpfolio: product spec (v1)

Built from `reports/Portfolio sharing pain points and competitors.md`.

## One line

One profile you fill in once. From it you get a fast page at a short link, a free PDF resume, and a business card that opens in any browser. It serves both job seekers and freelancers.

## Who it's for

- **Job seekers (corporate and tech):** send recruiters a link, a matching PDF, and find out whether anyone opened it.
- **Freelancers:** send clients a link with case studies, services and availability, and find out whether they looked.
- Many people are both. One profile, two **views**.

## Promises (what we never break)

1. **Readers never log in, install an app, or type a password.**
2. **Your PDF is always free.** No pay-to-download, ever.
3. **Your link outlives us.** Full JSON export at any time; custom domain on the free tier (v2); public redirect commitment.
4. **One source of truth.** The page, the PDF and the card come from the same data, so they never disagree.
5. **Honest billing.** Reminder before renewal, one-tap cancel. (Applies once paid tiers exist.)

## v1 scope

### Profile (one structured document)

- **Basics:** name, headline, location, remote preference, availability (open to work / taking clients / not looking), email, phone (hidden by default), photo, links.
- **Highlights:** 2–3 quantified results shown at the top (the "30-second facts" recruiters read first).
- **Experience:** company, role, dates, bullet points. A role can be marked **confidential**: the company name is shown as "a Series B fintech" or similar.
- **Projects / case studies:** title, problem, role, what was done, outcome/metric, links, images. Can be marked confidential (only shown on private links).
- **Skills, education, certifications.**
- **Services (freelance):** name, short description, starting price (optional), turnaround.
- **Testimonials:** quote, name, role, company. (v2: client confirms by email → "verified" badge.)

### Views

- **Recruiter view:** highlights, experience, projects, skills, education, PDF button.
- **Client view:** highlights, services, projects/case studies, testimonials, availability, contact.
- The owner picks which sections appear in each view. The public `/username` page uses a default view the owner chooses.

### Public page — `corpfolio.app/<username>`

- Server-rendered, fast, readable on a phone, minimal animation.
- Link previews (Open Graph image + title) for WhatsApp / LinkedIn / Slack.
- Shows "last updated" date.
- Buttons: **Download PDF**, **Save contact** (vCard), **Email**.

### Private share links — `corpfolio.app/<username>/s/<token>`

- One link per recruiter or client, with a label ("Google – Sr PM", "Acme redesign pitch").
- Chooses a view; can show confidential items; optional expiry; can be revoked.
- Owner sees: opened yes/no, open count, first and last opened time. No personal data about the reader is collected.
- Replaces password-protected portfolios.

### Business card

- QR code (download PNG/SVG, show full-screen on phone for scanning at events).
- vCard download (one tap "Save contact" on the reader's phone).
- No app on either side.

### PDF resume

- Generated from the recruiter view, single-column, readable by ATS software (real text, no tables/images for content).
- Free, unlimited.

### Templates

- 3 to start: **Minimal** (text-first), **Studio** (visual, for designers/creatives), **Ledger** (dense, for corporate/sales/finance).
- Switching template never touches content.

### Editor

- Works properly on a phone (the main complaint about LinkedIn/Wix mobile editing).
- Autosave; live preview.

### Account

- Sign in with email magic link or Google.
- Export everything as JSON. Delete account.

## v2 (after v1 is in people's hands)

- Verified testimonials (client confirms via email link).
- Verified work email badge; linked GitHub / Dribbble / Behance.
- Import from resume PDF and LinkedIn PDF export.
- Custom domains; static site export.
- Wallet pass (Apple/Google); NFC card support.
- Per-skill sub-views for multi-skill freelancers.
- Booking/contact form for freelancers.

## Out of scope

- Social feed, followers, likes. (Polywork's lesson: profiles are used in bursts.)
- Job board, lead-capture CRM.
- AI-written profile content. (AI may later _ask questions_ to draw out specifics; it never invents claims.)

## Stack

- **Next.js (App Router) + TypeScript + Tailwind:** server rendering for fast public pages and link previews; one codebase for app + API.
- **Supabase:** Postgres, auth (magic link + Google), storage for images.
- **Zod** schema for the profile document (stored as `jsonb`), shared by editor, page, PDF and export.
- **@react-pdf/renderer** for the PDF, **qrcode** for QR codes.
- Deploy on **Vercel**.

## Data model

- `profiles`: `id`, `user_id`, `username` (unique), `data` (jsonb, the profile document), `template`, `default_view`, `published`, `created_at`, `updated_at`.
- `share_links`: `id`, `profile_id`, `token` (unique, random), `label`, `view`, `show_confidential`, `expires_at`, `revoked_at`, `created_at`.
- `link_opens`: `id`, `share_link_id`, `opened_at`. (Nothing about the reader beyond the time.)
- Row-level security: owners read/write their own rows; public pages and token links are read on the server.

## Open questions

- Do recruiters mind being told their opens are tracked? (No evidence either way. v1 tracks opens only, not identity.)
- Pricing. v1 is free. Likely paid later: custom domain extras, more share links, freelancer tools.
