# Corpfolio: UX specification (Phase 1)

Status: **confirmed** (14 Dec 2026). Visual rules live in DESIGN.md. The edge-case table below reflects the code as of that date.
Product scope and promises live in `docs/SPEC.md`; this file covers how the screens are organised and behave.

## Project context

- **Product:** one profile, filled in once, that produces a page at a short link, a free PDF resume, and a QR business card. Private links per recruiter or client show whether they opened it.
- **Target users:**
  - _Owners:_ job seekers (corporate and tech) and freelancers. Many are both.
  - _Readers:_ recruiters, hiring managers and clients. They never sign in and spend seconds, not minutes.
- **Core user goal:**
  - _Owner:_ "When someone asks for my portfolio, I can send one link in ten seconds, and I'll know if they opened it."
  - _Reader:_ "Decide in under 30 seconds whether this person is worth a call, and get their PDF or contact details into my system."
- **Platform and stack:** responsive web, mobile-first for readers and for the editor. Next.js 16 App Router, React 19, Tailwind 4, server-rendered public pages.
- **Craft lens:** Standard (see question 1).

## 1. Information hierarchy

There are two audiences, so the hierarchy is set per surface. The three surfaces below are the ones that decide whether the product works.

### Public profile and private link (reader, mostly on a phone)

What the reader must take in during the first 3 seconds:

1. **Who and what:** name, headline, and availability status ("Open to roles", "Taking clients").
2. **Proof:** up to three highlights with numbers.
3. **The next step:** Download PDF, Save contact, Email. All three are visible without scrolling on a 375px screen.

Secondary, shown further down the page: experience, projects, services, testimonials, skills, education.

Progressively disclosed:

- Project details (problem, work, outcome) open when the reader picks a project.
- Confidential items appear only on a private link.
- The phone number appears only if the owner turns it on.

### Editor (owner, first visit and return visits)

1. **Save state:** whether the work is safe ("All changes saved", "Saving…", or an error).
2. **The section being edited.** Groups stay collapsed so the form never looks like a wall.
3. **What the reader will see:** the live preview on desktop, and a Preview button on mobile.

Secondary: the table that sets which sections each view shows.

### Private links (owner, while job hunting or pitching)

1. **Who has opened:** a dot for each link, with first and last opened time.
2. **Create a link:** a label, a view, confidential on or off, and an expiry.
3. **Copy:** copying a link needs one tap.

Secondary: links that have been turned off.

## 2. Screen inventory and layout skeleton

### Public (no sign-in)

| Route                   | Screen                                                                                                                                                                              | Primary action    | Secondary                  |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- | -------------------------- |
| `/`                     | Landing page, with a live card that builds as you type your name                                                                                                                    | Make your profile | See an example             |
| `/demo/[template]`      | Sample site in the look new sites start with, and in each theme                                                                                                                     | Make your profile | Switch theme, PDF, contact |
| `/[username]`           | Portfolio site, work first; `?view=` switches between the recruiter and client views. Its link-preview image is the owner's business card. An old address forwards here permanently | Download PDF      | Save contact, Email, links |
| `/[username]/s/[token]` | Private link, with confidential content and noindex                                                                                                                                 | Download PDF      | Save contact, Email        |
| `/login`                | Email magic link or Google                                                                                                                                                          | Send link         | Continue with Google       |

### Signed in

The top bar is Profile · Private links · Card · Settings, with the account and Sign out on the right.

| Route                   | Screen                                                                                                                                                                                                                                                                                         | Primary action        | Secondary                                                         |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | ----------------------------------------------------------------- |
| `/app` (no profile yet) | Choose your link (setup step 1 of 4)                                                                                                                                                                                                                                                           | Create my profile     | –                                                                 |
| `/app/setup`            | Résumé: import a résumé or LinkedIn PDF (step 2), then Your work: up to three live sites, repositories or write-ups (step 3)                                                                                                                                                                   | Import PDF / Continue | Skip at either step; a returning owner resumes here               |
| `/app/profile`          | Editor: rows in four sets (Design, Essentials, Proof, Extras). Design holds "Look" (colours, sculpture, fonts, theme) and "Page layout" (section order, layouts, advanced custom CSS), where a part's controls show once it is selected; a sticky preview on desktop or a bottom bar on mobile | Edit (autosaves)      | Copy link, Share, Publish, Switch preview view, Preview on mobile |
| `/preview`              | Full-page preview for the owner                                                                                                                                                                                                                                                                | –                     | PDF and contact with confidential details                         |
| `/app/links`            | Private links                                                                                                                                                                                                                                                                                  | Create link           | Copy, Turn off                                                    |
| `/app/card`             | QR card                                                                                                                                                                                                                                                                                        | Show full screen      | PNG, SVG, contact, PDF, PDF with confidential work                |
| `/app/settings`         | Settings                                                                                                                                                                                                                                                                                       | (per section)         | Publish, Copy link, Default view, Change link, Export, Delete     |

Layout skeletons:

```
Editor (≥1024px)                         Editor (<1024px)
┌──────────────────────┬───────────────┐ ┌──────────────────┐
│ Save state           │ [Recruiter|   │ │ Group ▸          │
│ Group ▾ The basics   │  Client]      │ │ Group ▸          │
│ Group ▸ Contact      │ ┌───────────┐ │ │ ...              │
│ Group ▸ Highlights   │ │ preview   │ │ ├──────────────────┤
│ ...                  │ │ (iframe,  │ │ │ Saved · Preview  │ sticky
│ Group ▸ Views table  │ │  sticky)  │ │ └──────────────────┘
└──────────────────────┴───────────────┘

Public profile (375px)
┌──────────────────┐
│ Name             │
│ Headline         │
│ ● Open to roles  │
│ [PDF][Contact][✉]│  ← above the fold
│ Highlight ×3     │
│ Experience …     │
└──────────────────┘
```

## 3. Interaction map

| Screen                | Control                                       | From → to                                                                                                                                                                                                                                                                   |
| --------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Landing               | Name input                                    | Typing updates the card's name, URL and QR code on every keystroke.                                                                                                                                                                                                         |
| Onboarding            | Link input                                    | Lowercases as you type and strips characters that aren't allowed. On submit, the button reads "Creating…". A taken or reserved name shows an inline alert; success opens the editor.                                                                                        |
| Editor                | Any field                                     | saved → dirty → (after 1s idle) saving → saved, or error. The error stays visible until the next successful save.                                                                                                                                                           |
| Editor                | Leaving the page with unsaved changes         | The browser's "leave site?" prompt appears.                                                                                                                                                                                                                                 |
| Editor                | Group summary                                 | Collapsed ↔ open. Only "Look" and "The basics" start open.                                                                                                                                                                                                                  |
| Editor                | List item: Add / Remove / Move up / Move down | Changes the list immediately, then autosaves.                                                                                                                                                                                                                               |
| Editor                | Skills and tags                               | Type, or paste a list, to add. A click renames one in place: Enter saves, Escape cancels, a name already in the list is refused. Drag one to move it, or use the arrows beside its name while renaming. Remove offers Undo.                                                 |
| Editor                | Look: Sculpture                               | Lit in the site's colours. The first one chosen also puts it behind the introduction. Projects without a picture get a cover of it.                                                                                                                                         |
| Public page           | Introduction with the stack sculpture         | It twists as the page is scrolled and returns to its still picture at the top. The rest of the sculptures drift. With reduced motion or data saving on, it stands still.                                                                                                    |
| Public page           | Introduction: Career line                     | The owner's dated jobs, to scale. A line sweeps across as the page opens and rests at today; the pointer, a finger on the squares, or scrolling on a phone takes it back through the years. With no dated job, or with Experience hidden, the page shows Statement instead. |
| Public page           | Projects: Step by step                        | One part of a project's story is open at a time. A result with a percentage fills that many of a hundred squares; opening the problem empties them.                                                                                                                         |
| Editor                | Preview of an empty section                   | A section on the site with nothing in it shows labelled sample content that only the owner sees.                                                                                                                                                                            |
| Setup                 | Import PDF                                    | The button reads "Reading your PDF…" (up to a minute). Found details fill only empty fields, then the work step opens. Nothing found says so and offers Continue. Skip goes straight to the work step.                                                                      |
| Setup                 | Continue (work step)                          | The button reads "Capturing your work…" while sites are screenshotted and repositories looked up in parallel. The work goes ahead of existing projects; any capture that failed is listed, with the work kept.                                                              |
| Editor                | Preview: point at or click a part             | Pointing outlines the part and shows its name, with Add here above and below it. A click opens that part's settings in Page layout; links and buttons on the page do nothing here.                                                                                          |
| Editor                | Preview: Add here                             | A menu of the sections and widgets this view doesn't show. The chosen one goes in that spot, with sample content only the owner sees until it is filled in, outlined for a moment, with Undo for 8 seconds.                                                                 |
| Editor                | Page layout: drag a section's grip            | The row follows the pointer and the others open the slot it will land in. Escape cancels. A drop reorders the preview at once, then autosaves, with Undo for 8 seconds. The header, introduction and footer stay in place.                                                  |
| Editor                | Page layout: Move up / Move down / Hide       | Reorders or hides a section among the shown ones, then autosaves. Move up is disabled on the first section, Move down on the last.                                                                                                                                          |
| Editor                | Page layout: Add a section                    | Shows a hidden section at the end of the shown ones, then autosaves, with Undo for 8 seconds.                                                                                                                                                                               |
| Editor                | Look: Theme                                   | Saves immediately with a toast that offers Undo for 8 seconds. Colours and font reset; corners, spacing and heading weight stay. A failure rolls back and says why.                                                                                                         |
| Editor                | Look: colours, fonts, shape                   | Colours, font pairing, corners, spacing and heading weight show in the preview as you change them (no reload) and save on their own. A hard-to-read pair is flagged with a Fix button but can be kept. Reset to theme clears every change (with Undo).                      |
| Editor                | Page layout: Advanced, custom CSS             | Collapsed by default. Autosaves through a server check; what it drops is listed with its line and reason. A refused sheet shows "Not saved" and the site keeps the last saved one. The switch stops serving the CSS but keeps the text.                                     |
| Public site           | Address ends in `?css=off`                    | Shows the site without the owner's CSS, with a notice and a link to the styled page.                                                                                                                                                                                        |
| Editor                | Project: link field loses focus, or Refresh   | Takes a screenshot of a site or fetches a repository's details; the status line says what was found or why not.                                                                                                                                                             |
| Editor                | Project: Upload image / Remove image          | Uploads PNG, JPEG or WebP up to 5 MB and shows it instead of the screenshot; removing it brings the screenshot back. The removed file is deleted when the profile saves.                                                                                                    |
| Editor                | View table checkbox                           | Toggles a section in a view, then autosaves.                                                                                                                                                                                                                                |
| Editor                | Preview tabs (Recruiter / Client)             | Swaps the preview iframe. The iframe reloads only after a content save or a view change, never per keystroke; theme and custom CSS changes reach it without reloading.                                                                                                      |
| Links                 | Create link                                   | The button reads "Creating…", then the new row appears, the link is copied to the clipboard, and a status line confirms it. A failure shows an inline alert.                                                                                                                |
| Links                 | Copy                                          | The label changes to "Copied" for about 2 seconds.                                                                                                                                                                                                                          |
| Links                 | Turn off                                      | The link is turned off immediately and moves to "Turned off". Its page and PDF stop working.                                                                                                                                                                                |
| Card                  | Show full screen                              | Shows the QR at full screen and keeps the screen awake (wake lock). Esc or the close button exits.                                                                                                                                                                          |
| Settings              | Publish, Default view                         | Saves immediately, then a toast appears at the bottom.                                                                                                                                                                                                                      |
| Settings              | Change link                                   | The button shows a pending state, then a status line shows success or the error. The old address keeps forwarding to the new one, and nobody else can claim it.                                                                                                             |
| Settings              | Delete account                                | The username must be typed to enable it. Success signs out and returns to `/`.                                                                                                                                                                                              |
| Login                 | Send link                                     | idle → sending → "Check your email". An error shows an inline alert.                                                                                                                                                                                                        |
| Private link (reader) | Open                                          | Logged as an open unless the request is from a bot or a link preview, or from the owner. A link that's off or expired shows a plain explanation.                                                                                                                            |

## 4. Edge cases

✅ = handled today, ⚠️ = partly handled, ❌ = missing. Phase 4 builds whatever isn't ✅.

| Case                                          | Where                            | Status                                                                                                                                                                                                                                                                                                             |
| --------------------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| First visit with an empty profile             | Editor                           | ✅ Onboarding asks for name, headline, link and goal. A name typed on the landing page is filled in. The editor then shows a three-step checklist (basics, contact, publish), then two things worth adding that don't hold publishing back (work, one result); each opens its section and focuses the first field. |
| A section with no content yet                 | Public page                      | ✅ Empty sections are hidden.                                                                                                                                                                                                                                                                                      |
| A view with every section switched off        | Public page                      | ✅ The page still shows the header with name, headline and contact, so it works as a card. The editor warns the owner when a view has nothing to show.                                                                                                                                                             |
| No private links yet, or only turned-off ones | Links                            | ✅ Separate empty states for each.                                                                                                                                                                                                                                                                                 |
| Profile not published                         | Card, public page                | ✅ New profiles start unpublished. The card shows a warning with a Publish button; the public URL returns a real 404.                                                                                                                                                                                              |
| Loading                                       | Editor, Links, Card              | ✅ Layout-matched skeletons on every owner screen.                                                                                                                                                                                                                                                                 |
| Slow network or offline while editing         | Editor                           | ✅ Autosave retries with backoff (2, 5, 10, 30 s), retries as soon as the browser is back online, has a Retry now button and warns before leaving with unsaved edits.                                                                                                                                              |
| Server error on any page                      | All                              | ✅ `error.tsx` with Try again, `global-error.tsx` and a designed 404.                                                                                                                                                                                                                                              |
| Username or link doesn't exist                | `/[username]`, `/s/[token]`      | ✅ The proxy answers missing or malformed names and links with HTTP 404 before the page streams.                                                                                                                                                                                                                   |
| Link turned off or expired                    | Private link                     | ✅ A plain explanation.                                                                                                                                                                                                                                                                                            |
| Clipboard blocked                             | Links                            | ✅ Copy falls back to `execCommand`, then to a selected read-only field with a toast explaining what to do.                                                                                                                                                                                                        |
| Undoing "Turn off"                            | Links                            | ✅ Turning off asks first; a toast offers Undo, and turned-off links have Turn back on.                                                                                                                                                                                                                            |
| Long name, headline or company                | Card, public templates, OG image | ✅ Card text clamps and breaks; templates wrap unbroken strings (`overflow-wrap: anywhere`); the OG image shortens text and steps the name size down. Checked at 375px with a 33-character name and a 79-character email.                                                                                          |
| 20+ roles or projects, or 50+ links           | Editor, Links                    | ❌ Still untested. The schema caps roles at 20 and projects at 12; private links have no cap or pagination.                                                                                                                                                                                                        |
| PDF has nothing readable, or import is off    | Setup                            | ✅ An empty result says so and offers Continue; with no API key the step explains import isn't set up. 10 imports a day per account.                                                                                                                                                                               |
| A site can't be screenshotted                 | Setup, Editor                    | ✅ The work is kept as a text tile and the reason is shown; Refresh tries again, or the owner uploads an image.                                                                                                                                                                                                    |
| Public site turned off                        | Public page, preview image       | ✅ Both return 404. Private links keep their own card preview.                                                                                                                                                                                                                                                     |
| Missing or broken photo or project image      | Site                             | ✅ Initials stand in for the photo; a broken project image falls back to its title panel.                                                                                                                                                                                                                          |
| Permission limits                             | –                                | Not applicable in v1: every account is a single owner.                                                                                                                                                                                                                                                             |

## Assumptions in the brief I'd challenge

1. **"Fill it in once" assumes people will fill in a ten-section form.** The research says long forms are where users drop out, and importing a resume is v2. The editor needs a short guided first run (about 5 fields, then publish) before the full form. This is the biggest UX gap.
2. **The editor is treated as the home screen.** Once the profile exists, people come back to send a link and check whether it was opened, not to edit. That suggests `/app` should open on Private links for returning users (question 2).
3. **Open tracking is presented as pure upside.** Readers aren't told that opens are recorded. A one-line note on private pages, such as "The sender sees that this link was opened, not who you are", would build trust, and the research flagged this as untested.

## Questions before Phase 2

1. **Craft lens:** keep it Standard (recommended: this is web, and the templates are editorial), or turn on the Apple-design lens?
2. **Home after setup:** should returning users land on Private links instead of the editor?
3. **Visual direction:** should Phase 2 keep the current identity (porcelain and postbox green, Schibsted Grotesk) and tighten it into tokens, or start fresh from reference screenshots you attach?
