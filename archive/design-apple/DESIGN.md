---
name: Corpfolio
description: One profile, shared as a short link, a free PDF and a scan-to-save business card.
colors:
  porcelain: "#ecefec"
  card: "#ffffff"
  mist: "#f4f6f4"
  rule: "#d3d9d5"
  rule-strong: "#aeb7b2"
  ink: "#18202b"
  graphite: "#3b4552"
  slate: "#5a6472"
  fog: "#6b7580"
  on-ink: "#e7ece9"
  on-ink-muted: "#b8c2bd"
  postbox: "#0d5c48"
  postbox-dark: "#094536"
  postbox-wash: "#eaf0ec"
  signal: "#e9b949"
  signal-wash: "#fbf3d9"
  signal-edge: "#e2c66f"
  danger: "#a3271b"
  danger-wash: "#fbf1ef"
  danger-edge: "#e5b8b2"
typography:
  hero:
    fontFamily: "Allo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3.25rem"
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: "-0.01em"
  display:
    fontFamily: "Allo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.1
  headline:
    fontFamily: "Allo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.625rem"
    fontWeight: 700
    lineHeight: 1.2
  title:
    fontFamily: "Allo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.3
  lead:
    fontFamily: "Allo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.5
  body:
    fontFamily: "Allo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.55
  small:
    fontFamily: "Allo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.45
  caption:
    fontFamily: "Allo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.35
rounded:
  sm: "7.2px"
  md: "9.6px"
  lg: "12px"
  xl: "16.8px"
  2xl: "21.6px"
  full: "9999px"
spacing:
  control: "44px"
  control-sm: "36px"
  control-lg: "48px"
  page-x: "16px"
  page-x-sm: "24px"
components:
  button-primary:
    backgroundColor: "{colors.postbox}"
    textColor: "{colors.card}"
    typography: "{typography.small}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "{spacing.control}"
  button-primary-hover:
    backgroundColor: "{colors.postbox-dark}"
  button-outline:
    backgroundColor: "rgb(24 32 43 / 0.07)"
    textColor: "{colors.ink}"
    typography: "{typography.small}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "{spacing.control}"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.card}"
    rounded: "{rounded.full}"
    height: "{spacing.control}"
  input:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "{spacing.control}"
  group:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.2xl}"
    padding: "16px"
  notice-signal:
    backgroundColor: "{colors.signal-wash}"
    textColor: "{colors.ink}"
    rounded: "{rounded.2xl}"
    padding: "16px"
  business-card:
    backgroundColor: "{colors.postbox}"
    textColor: "{colors.card}"
    rounded: "{rounded.2xl}"
    padding: "20px"
---

# Design System: Corpfolio

## Overview

**Creative North Star: "The Postbox"**

Corpfolio is dependable delivery. A job seeker or freelancer drops their work in once and it arrives every time: at a recruiter's inbox as a link, on a client's phone as a contact, on a desk as a PDF. The interface behaves like a well-run post office: calm, plain, legible from across the room, never clever at the reader's expense. The colour of the brand is the colour of the postbox, a deep green that means "this will get there".

The app chrome stays quiet so the person's own profile is the loudest thing on screen. Since the December 2026 refresh it follows Apple's interface conventions, translated for the web: white groups resting on a porcelain page (the iOS Settings model), a translucent bar that content scrolls under, capsule buttons that answer the press instantly, large titles, and one object that moves under the hand like a real thing: the green business card.

Rejected on purpose: SaaS-card kits with shadows on every panel, gradient washes, eyebrow labels over headings, dark mode as a default look, and any visual trick that makes the reader install, sign up or wait.

**Key Characteristics:**

- Porcelain page, white grouped surfaces with no outline, inset hairlines between rows; no decorative shadows.
- One family (Allo) on a fixed rem scale; weight, not colour, carries hierarchy.
- Postbox green marks the single primary action and the current selection; nothing else is green.
- The business card is the signature object and the only lifted surface.
- 44px touch targets everywhere; the app is used on phones at events.

## Colors

A cool, low-chroma neutral set with one committed green and two signal colours used sparingly.

### Primary

- **Postbox** (#0d5c48): The primary button, the current nav item, focus rings, links, the business card's face. One primary action per view.
- **Postbox Dark** (#094536): Hover and pressed state of postbox surfaces only.
- **Postbox Wash** (#eaf0ec): Selected rows and quiet success backgrounds.

### Secondary

- **Signal** (#e9b949): The "opened" mark on private links and notice edges. Never text; it fails contrast on white.
- **Signal Wash** (#fbf3d9) with **Signal Edge** (#e2c66f): Notices that need attention but are not errors ("your page is off", local-mode banner).
- **Danger** (#a3271b), **Danger Wash** (#fbf1ef), **Danger Edge** (#e5b8b2): Destructive actions and error messages only.

### Neutral

- **Porcelain** (#ecefec): The page.
- **Card** (#ffffff): Panels, inputs, menus.
- **Mist** (#f4f6f4): Section headers, input prefixes, tab rails.
- **Rule** (#d3d9d5) and **Rule Strong** (#aeb7b2): Hairlines; strong for input borders and hover.
- **Ink** (#18202b): Text and the dark marketing band.
- **Graphite** (#3b4552), **Slate** (#5a6472), **Fog** (#6b7580): Secondary text, in that order of emphasis. Fog is the floor for readable text on white.
- **On Ink** (#e7ece9) and **On Ink Muted** (#b8c2bd): Text on the ink band.

**The One Green Rule.** If two things on a screen are postbox green, one of them is wrong. Green means "the thing to do next" or "where you are".

**The Signal Is Not Text Rule.** Signal mustard is a mark, a dot or an edge. Text on a signal wash is ink.

## Typography

**Interface font:** Allo (the `allo-font` npm package, SIL OFL 1.1; fallback a metric-matched Arial, then ui-sans-serif, system-ui). A friendly variable sans with weight 100–900, automatic optical sizing and a roundness axis left at its default (50). Warm enough for a personal product, plain enough for forms; optical sizing keeps captions open and headlines tight without per-size tuning.

**Template fonts** (public pages only, never in app chrome): Newsreader for Minimal, Syne for Studio, IBM Plex Sans Condensed for Ledger. Each template carries its own voice; the app never borrows it except in the template picker swatch.

### Hierarchy

- **Hero** (700, 3.25rem, 1.02, -0.01em): Landing page headline only.
- **Display** (700, 2.25rem, 1.1): The large title (h1) of every app screen, sign-in and status pages; the full-screen card name.
- **Headline** (700, 1.625rem, 1.2): The large card name; landing section heads on phones.
- **Title** (700, 1.375rem, 1.3): Card names, landing section heads.
- **Lead** (600, 1.125rem, 1.5): Section headings inside a screen.
- **Body** (400, 1.0625rem, 1.55): Paragraphs and input text. 17px so iOS never zooms on focus.
- **Small** (400 or 600, 0.9375rem, 1.45): Labels, hints, button text, table cells.
- **Caption** (400, 0.8125rem, 1.35): Timestamps, meta, card host line.

**The Optical Size Rule.** Allo tightens its own spacing as it grows, so headings take no negative letter-spacing beyond the hero's -0.01em.

**The One Roundness Rule.** Allo's roundness axis stays at its default everywhere. Changing `"ROND"` per element makes the interface look like two typefaces.

**The Fixed Scale Rule.** Every size in app chrome is one of the eight tokens above. A `text-[1.05rem]` in a diff is a bug.

## Layout

Single-column screens capped at 48rem (settings, links) to 64rem (card, editor with preview). Page gutters are 16px on phones and 24px from 640px. The editor splits into form and live preview at 1024px; below that the preview is one tap away in a sticky bottom bar that respects the safe-area inset. Vertical rhythm between sections is 40px; a section heading sits 12px above its group; groups stack 16px apart. Breakpoints are Tailwind's defaults (640, 768, 1024, 1280).

## Elevation & Depth

Three layers, each with one job.

1. **The page** is porcelain.
2. **Groups** are white, 21.6px-rounded, with no border and no shadow: the step from porcelain to white is the edge. Rows inside a group are divided by a rule hairline that starts 16px in (20px from 640px), where the row's text starts, and runs to the far edge. Things that sit inside a white group and need their own edge (list items in the editor) are mist wells with a faint rule ring.
3. **Bar material** (`.material-bar`): porcelain at 72% with a 20px blur and 180% saturation, for chrome that floats over scrolling content: the app header, the landing header, the editor's phone toolbar. Its lower edge (`.scroll-edge`) appears only once content is underneath, driven by scroll position. With reduced transparency or more contrast it turns solid porcelain with a plain rule.

**Shadow Vocabulary:**

- **card** (`0 1px 0 #d3d9d5, 0 18px 40px -18px rgb(24 32 43 / 0.35)`): The business card, and only the business card.
- **segment** (`0 1px 2px rgb(24 32 43 / 0.1), 0 0 0 0.5px rgb(24 32 43 / 0.06)`): A chip resting on its track: the selected segment of a segmented control, a switch thumb.
- Overlays (dialogs) dim the page with ink at 30%, unblurred so the thing being confirmed stays readable, and take a 1px ring, not a drop shadow.

**The One Lifted Object Rule.** Only the business card leaves the table. Groups are separated by tint, chips by the segment shadow, overlays by the dimmed page; nothing else gets a shadow.

**The Glass Is Chrome Rule.** Bar material is for bars that content scrolls under. Never put it on a group or a card, and never stack one translucent layer on another.

## Shapes

Two families. **Things you press are capsules**: buttons, the nav segments, tab segments, switches, icon buttons (circles). **Things that hold content are rounded rectangles**: inputs and selects 9.6px, list wells and notices inside a group 16.8px, groups, notices and the business card 21.6px, dialogs 24px. Borders are 1px; selection is a 2px postbox border.

## Components

**Buttons** are confident, short-worded capsules. Every button answers on pointer-down: it scales to 97% in 100ms, ease-out, and its fill darkens. Primary: postbox fill, white small-semibold text, 44px tall, 20px side padding, 3px postbox ring at 50% on focus. Gray (the `outline` variant, kept for its call sites): ink at 7% fill, no border, ink text, Apple's gray button. Ghost: transparent, ink at 6% on hover, for row actions. Danger: danger fill, enabled only after the confirmation is typed. Sizes: sm 36px, default 44px, lg 48px. Disabled is 50% opacity, never hidden.

**Inputs** are white, 44px, rule-strong border, body-size text. Focus turns the border postbox and adds the ring. Errors put the message below in danger small text, announced with `role="alert"`. Prefixed inputs (the username field) carry the host in a mist segment.

**Switches** have iOS proportions, 51 by 31px, postbox when on, with a white thumb carrying the segment shadow. While pressed the thumb stretches 4px toward the side it will travel to. Every setting that saves instantly is a switch; every setting that needs a submit is a form with a button.

**Notices** come in three tones: signal (needs attention), danger (went wrong) and postbox wash (done). Each is a rounded box (21.6px on the page, 16.8px inside a group) with a 1px edge in its tone and ink text.

**Toasts** (sonner) sit bottom-centre above the mobile action bar, ink background, white text, with an Undo action whenever the change is reversible.

**Navigation** is a translucent top bar: the wordmark, then Profile, Links, Card, Settings as a segmented control, a capsule track of ink at 6% in which the current screen is a white chip with the segment shadow. The editor's Recruiter view / Client view tabs are the same control.

**Settings and lists** use grouped rows: a section heading (lead, semibold) above a white group; each row is a label on the left and its control on the right (switch, select, button), at least 56px tall.

**Signature: the Business Card.** A 1.75:1 postbox-green card: name (title, bold, two lines max), headline (caption, white at 80%, three lines max), host link (caption, semibold), and a QR code on a white inset panel at full card height. It appears on the landing page, the Card screen, the full-screen scan mode and, redrawn at 1200 by 630, as the link-preview image. It is the one object that moves like an object, and it follows Apple's fluid-interface rules (WWDC 2018):

- **Direct manipulation.** Drag it sideways and it turns 1:1 with the hand; one card width of travel is half a turn. A 10px slop separates a tap from a drag, and a mostly vertical move is left to the page as a scroll (`touch-action: pan-y`).
- **Interruptible.** Grabbing it mid-turn takes it from its on-screen angle, never from where it was heading.
- **Velocity handoff and momentum projection.** On release the spring starts at the finger's speed (measured over the last 100ms), and the card lands on the face nearest where a flick would stop (Apple's projection, deceleration rate 0.99). A hard flick spins it more than once.
- **Springs, in Apple's terms** (damping ratio, response): following the pointer 1.0 / 0.35s; a tap or key turn 1.0 / 0.45s (no momentum in, so no bounce out); a throw 0.8 / 0.4s (Apple's rotation spring: the hand gave it momentum). Hand-rolled in `business-card.tsx`; no animation library.
- **Tilt.** A mouse or trackpad tilts it up to 9° toward the pointer with a soft sheen. Touch never tilts.
- Click, tap, Enter or Space turns it over one half-turn, always the same way, to a white back with the contact details.
- **Reduced motion** removes tilt, dragging and rotation, and the sides crossfade in 200ms. The full-screen scan mode never moves: a QR code is read flat.

## Do's and Don'ts

### Do:

- **Do** use one postbox-green action per view and make every other action gray or ghost.
- **Do** keep every touch target at least 44px (36px only for secondary row actions).
- **Do** confirm destructive actions in an AlertDialog or by typing the username, and offer Undo in a toast when the action is reversible.
- **Do** break long owner-typed text (`overflow-wrap: anywhere`): emails and URLs must never push a phone layout sideways.
- **Do** show a skeleton with the final layout's shape while data loads, never a bare "Loading…".
- **Do** say what happened and what to do next in every error, in plain words, without apologising.

### Don't:

- **Don't** put a shadow on anything but the business card and a chip on its track; groups never get a border or a shadow.
- **Don't** use a raw hex value or an arbitrary `text-[..rem]` size in app chrome; add a token first.
- **Don't** put a coloured bar down one side of a rounded box; tint the whole box instead.
- **Don't** add eyebrow labels, all-caps headings or "→" arrows on buttons.
- **Don't** use emoji or unicode glyphs as icons; use lucide.
- **Don't** open a modal where an inline control would do; dialogs are for confirmation and the full-screen card.
- **Don't** set signal mustard as text colour.
