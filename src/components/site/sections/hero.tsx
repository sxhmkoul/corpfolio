import type { CSSProperties } from "react";
import { BusinessCard } from "@/components/business-card";
import { mediaUrl } from "@/lib/media/url";
import { careerOf, monthOf } from "@/lib/profile/career";
import { statusLabel, workSetup } from "@/lib/profile/format";
import type { Project } from "@/lib/profile/schema";
import type { HeroLayout } from "@/lib/profile/site-options";
import { cn } from "@/lib/utils";
import { Artwork, MOVING, coverFor } from "../artwork";
import { CareerLine } from "../career-line";
import { contactLinks } from "../contacts";
import { FitName, fitWithin } from "../fit-name";
import { ProjectImage } from "../project-image";
import { tileImage } from "../project-media";
import { ProjectThumb } from "../project-tile";
import { StageLights } from "../stage-lights";
import { StageMoves } from "../stage-moves";
import type { SiteContext } from "../types";
import { display, frame, link, muted, prose, SiteButton, tap } from "../ui";

const factsOf = ({ profile }: SiteContext) => {
  const b = profile.data.basics;
  return [statusLabel(b), b.location, workSetup(b)].filter(Boolean);
};

const nameOf = (ctx: SiteContext) => ctx.profile.data.basics.name || ctx.username;

/** The name at the theme's own size, or smaller when its longest word would not fit. */
function Name({ ctx, max = "var(--site-hero-size)", within }: { ctx: SiteContext; max?: string; within?: number }) {
  return (
    <FitName
      as="h1"
      name={nameOf(ctx)}
      max={max}
      within={within}
      className="max-w-[max(18ch,calc(var(--units)*var(--site-glyph)*1em))] leading-(--site-hero-leading) text-balance"
    />
  );
}

function Headline({ ctx, className }: { ctx: SiteContext; className?: string }) {
  const { headline } = ctx.profile.data.basics;
  if (!headline) return null;
  return (
    <p className={cn("max-w-[40ch] text-[clamp(1.25rem,2.4vw,1.6rem)] leading-snug text-balance", className)}>
      {headline}
    </p>
  );
}

function Facts({ ctx, className }: { ctx: SiteContext; className?: string }) {
  const facts = factsOf(ctx);
  if (facts.length === 0) return null;
  return (
    <ul className={cn("flex flex-wrap gap-x-6 gap-y-1 text-[0.98rem]", muted, className)}>
      {facts.map((f) => (
        <li key={f}>{f}</li>
      ))}
    </ul>
  );
}

function Actions({ ctx, className }: { ctx: SiteContext; className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-3", className)}>
      <SiteButton href={ctx.links.pdf} primary>
        Download résumé
      </SiteButton>
      <SiteButton href={ctx.links.vcf}>Save contact</SiteButton>
    </div>
  );
}

function Contacts({ ctx, className }: { ctx: SiteContext; className?: string }) {
  const contacts = contactLinks(ctx);
  if (contacts.length === 0) return null;
  return (
    <ul aria-label="Contact" className={cn("flex flex-wrap gap-x-6 text-[0.98rem]", className)}>
      {contacts.map((c) => (
        <li key={c.href}>
          <a className={cn(link, tap)} href={c.href} rel={c.rel}>
            {c.text}
          </a>
        </li>
      ))}
    </ul>
  );
}

const Summary = ({ ctx, className }: { ctx: SiteContext; className?: string }) =>
  ctx.profile.data.basics.summary ? <p className={cn(prose, className)}>{ctx.profile.data.basics.summary}</p> : null;

const space =
  "pt-[calc(var(--site-section-y)*0.875*var(--site-space,1))] pb-[calc(var(--site-section-y)*var(--site-space,1))] sm:py-[calc(var(--site-section-y)*1.5*var(--site-space,1))]";

/** Name, headline, facts, summary, actions and contacts, top to bottom. */
function Standard({ ctx }: { ctx: SiteContext }) {
  return (
    <div className={cn(frame, space)}>
      <div className={fitWithin}>
        <Name ctx={ctx} />
      </div>
      <Headline ctx={ctx} className="mt-5" />
      <Facts ctx={ctx} className="mt-6" />
      <Summary ctx={ctx} className="mt-8" />
      <Actions ctx={ctx} className="mt-10" />
      <Contacts ctx={ctx} className="mt-8" />
    </div>
  );
}

function Poster({ ctx }: { ctx: SiteContext }) {
  return (
    <div className={cn(frame, space)}>
      <div className={fitWithin}>
        <FitName as="h1" name={nameOf(ctx)} max="12rem" className="leading-[0.95]" />
      </div>
      <div className="mt-10 grid gap-8 border-t-[0.375rem] border-(--site-ink) pt-6 md:grid-cols-2 md:gap-16">
        <div className="flex flex-col gap-5">
          <Headline ctx={ctx} />
          <Facts ctx={ctx} />
        </div>
        <div className="flex flex-col gap-8">
          <Summary ctx={ctx} />
          <Actions ctx={ctx} />
          <Contacts ctx={ctx} />
        </div>
      </div>
    </div>
  );
}

function Portrait({ ctx }: { ctx: SiteContext }) {
  const { site, basics } = ctx.profile.data;
  return (
    <div
      className={cn(frame, space, "grid items-end gap-10 md:grid-cols-[minmax(0,1fr)_minmax(16rem,26rem)] md:gap-16")}
    >
      <div className="aspect-square overflow-hidden rounded-(--site-radius) bg-(--site-surface) sm:max-w-sm md:order-last md:aspect-[4/5] md:max-w-none">
        <ProjectImage
          src={mediaUrl(site.hero.image)}
          alt={basics.name || ctx.username}
          fallback={null}
          eager
          sizes="26rem"
        />
      </div>
      <div className={fitWithin}>
        <Name ctx={ctx} />
        <Headline ctx={ctx} className="mt-5" />
        <Facts ctx={ctx} className="mt-6" />
        <Summary ctx={ctx} className="mt-8" />
        <Actions ctx={ctx} className="mt-10" />
        <Contacts ctx={ctx} className="mt-8" />
      </div>
    </div>
  );
}

function Cover({ ctx, src, alt }: { ctx: SiteContext; src: string; alt: string }) {
  return (
    <>
      <div className="h-[clamp(16rem,58vh,42rem)] overflow-hidden bg-(--site-surface)">
        <ProjectImage src={src} alt={alt} fallback={null} top eager sizes="100vw" />
      </div>
      <div className={cn(frame, "pb-[calc(var(--site-section-y)*1.25*var(--site-space,1))]")}>
        <div className={fitWithin}>
          {/* The name's panel cuts into the picture, in the page's own colour. */}
          <div className="relative -mt-16 -ml-5 w-fit max-w-full bg-(--site-bg) pt-8 pr-8 pl-5 sm:-mt-28 sm:-ml-8 sm:pt-10 sm:pr-14 sm:pl-8">
            <Name ctx={ctx} within={0.84} />
          </div>
        </div>
        <div className="mt-6 grid gap-8 md:mt-12 md:grid-cols-2 md:gap-16">
          <div className="flex flex-col gap-5">
            <Headline ctx={ctx} />
            <Facts ctx={ctx} />
          </div>
          <div className="flex flex-col gap-8">
            <Summary ctx={ctx} />
            <Actions ctx={ctx} />
            <Contacts ctx={ctx} />
          </div>
        </div>
      </div>
    </>
  );
}

/** The largest a name of this many words may be, so a long one leaves room for the sculpture. */
const STAGE_NAME = ["14rem", "14rem", "12rem", "9rem"];

/** The sculpture fills the first screen and the name stands across its foot. */
function Stage({ ctx }: { ctx: SiteContext }) {
  const { art } = ctx;
  if (!art) return null;
  const name = nameOf(ctx);
  const words = name.split(/\s+/).filter(Boolean);
  return (
    <>
      <div data-part="stage" className="relative flex min-h-[min(100svh,66rem)] flex-col justify-end overflow-clip">
        <Artwork
          art={art.key}
          tone={art.tones[ctx.profile.data.site.hero.surface]}
          eager
          moves={MOVING.includes(art.key)}
          sizes="(min-width: 48rem) 70rem, 120vw"
        />
        <div aria-hidden className="site-scrim" />
        <StageLights />
        {MOVING.includes(art.key) && <StageMoves art={art.key} />}
        <div className={cn(frame, "relative w-full pt-[min(55svh,29rem)] pb-10 md:pt-32 md:pb-14")}>
          <div className={fitWithin}>
            <FitName
              as="h1"
              name={name}
              max={`min(${STAGE_NAME[words.length] ?? "7rem"},25svh)`}
              className="leading-[0.9] text-balance"
            >
              {words.map((word, i) => (
                <span key={i}>
                  {i > 0 && " "}
                  <span className="site-word">
                    <span style={{ "--i": i } as CSSProperties}>{word}</span>
                  </span>
                </span>
              ))}
            </FitName>
          </div>
          <div className="site-after mt-7 grid gap-x-16 gap-y-7 md:mt-9 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
            <div className="flex flex-col gap-3">
              <Headline ctx={ctx} />
              <Facts ctx={ctx} />
            </div>
            <Actions ctx={ctx} />
          </div>
        </div>
      </div>
      <Statement ctx={ctx} />
    </>
  );
}

/** The jobs this reader can see elsewhere on the page, as time. Like a project, one its view hides is not hinted at. */
const shownCareer = ({ profile, updatedAt }: SiteContext) =>
  profile.sections.includes("experience") ? careerOf(profile.data.experience, monthOf(new Date(updatedAt))) : [];

/** The owner's career to scale fills the first screen, over their name. One line draws both as the page opens. */
function Career({ ctx }: { ctx: SiteContext }) {
  const b = ctx.profile.data.basics;
  const words = nameOf(ctx).split(/\s+/).filter(Boolean).length;
  return (
    <>
      <div data-part="career">
        <div className={cn(frame, "flex w-full flex-1 flex-col pb-8 md:pb-12")}>
          <CareerLine
            jobs={shownCareer(ctx)}
            updated={monthOf(new Date(ctx.updatedAt))}
            idle={b.status === "not_looking" ? "" : statusLabel(b)}
          />
          <div className={cn(fitWithin, "site-drawn pt-7 md:pt-9")}>
            <FitName
              as="h1"
              name={nameOf(ctx)}
              max={`min(${STAGE_NAME[words] ?? "7rem"},21svh)`}
              className="leading-[0.92] text-balance"
            />
          </div>
          <div className="site-after mt-6 grid gap-x-16 gap-y-6 md:mt-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
            <div className="flex flex-col gap-3">
              <Headline ctx={ctx} />
              <Facts ctx={ctx} />
            </div>
            <Actions ctx={ctx} />
          </div>
        </div>
      </div>
      <Statement ctx={ctx} />
    </>
  );
}

/** The owner's summary as an opening statement. Its words light up as the reader scrolls to them. */
function Statement({ ctx }: { ctx: SiteContext }) {
  const { summary } = ctx.profile.data.basics;
  if (!summary && contactLinks(ctx).length === 0) return null;
  const words = summary.split(/\s+/).filter(Boolean);
  return (
    <div
      className={cn(
        frame,
        "flex flex-col gap-9 py-[calc(var(--site-section-y)*1.25*var(--site-space,1))] sm:py-[calc(var(--site-section-y)*1.9*var(--site-space,1))]",
      )}
    >
      {summary && (
        <p
          className={cn(
            "site-statement font-medium text-pretty",
            summary.length > 420
              ? "max-w-[52ch] text-[clamp(1.2rem,2vw,1.6rem)] leading-[1.45]"
              : "max-w-[40ch] text-[clamp(1.45rem,3vw,2.4rem)] leading-[1.28]",
          )}
        >
          {words.map((word, i) => (
            <span key={i} style={{ "--at": (i / words.length).toFixed(3) } as CSSProperties}>
              {word}{" "}
            </span>
          ))}
        </p>
      )}
      <Contacts ctx={ctx} />
    </div>
  );
}

function CardStage({ ctx }: { ctx: SiteContext }) {
  const { basics: b, card } = ctx.profile.data;
  const name = b.name || ctx.username;
  return (
    <div className={cn(frame, space, "flex flex-col items-center gap-10 text-center")}>
      {/* Owner CSS stops at this part (its @scope limit), and nothing inside reads a site variable. */}
      <div data-part="card" style={{ color: ctx.cardCaption }} className="w-full max-w-[34rem] text-left">
        <BusinessCard
          name={name}
          headline={b.headline}
          host={ctx.card.host}
          qrSvg={ctx.card.qrSvg}
          details={ctx.card.details}
          look={card}
          className="[&>p]:text-current"
        />
      </div>
      {/* The card already shows the name, so the heading prints what the owner does and keeps the name for screen readers. */}
      <h1 className={cn(display, "max-w-[22ch] text-[clamp(1.75rem,4.2vw,3.25rem)] leading-[1.08] text-balance")}>
        {b.headline ? (
          <>
            <span className="sr-only">{name}. </span>
            {b.headline}
          </>
        ) : (
          name
        )}
      </h1>
      <Facts ctx={ctx} className="justify-center" />
      <Summary ctx={ctx} />
      <Actions ctx={ctx} className="justify-center" />
    </div>
  );
}

function Strip({ ctx, projects }: { ctx: SiteContext; projects: Project[] }) {
  return (
    <div className={space}>
      <div className={cn(frame, "grid items-end gap-8 md:grid-cols-[minmax(0,1fr)_auto]")}>
        <div className={fitWithin}>
          <Name ctx={ctx} />
          <Headline ctx={ctx} className="mt-5" />
          <Facts ctx={ctx} className="mt-6" />
        </div>
        <Actions ctx={ctx} />
      </div>
      <ul
        tabIndex={0}
        aria-label="Selected work"
        className="mt-12 flex snap-x snap-proximity scroll-px-(--edge) gap-4 overflow-x-auto px-(--edge) pb-4 [--edge:1.25rem] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--site-ink) sm:[--edge:max(2rem,calc((100vw-var(--site-max))/2+2rem))]"
      >
        {projects.slice(0, 6).map((p, i) => (
          <li key={p.id} className="w-[min(82vw,30rem)] shrink-0 snap-start">
            <a href="#projects" className="group flex flex-col gap-3">
              <ProjectThumb p={p} cover={coverFor(ctx, i)} linked={false} sizes="30rem" className="aspect-[16/10]" />
              {tileImage(p) && (
                <span className="font-semibold underline-offset-4 group-hover:underline group-hover:decoration-2">
                  {p.title}
                </span>
              )}
            </a>
          </li>
        ))}
      </ul>
      <div className={cn(frame, "mt-10 flex flex-col gap-8")}>
        <Summary ctx={ctx} />
        <Contacts ctx={ctx} />
      </div>
    </div>
  );
}

function FactSheet({ ctx }: { ctx: SiteContext }) {
  const b = ctx.profile.data.basics;
  const rows: [string, React.ReactNode][] = [
    ["Work", b.headline],
    ["Status", statusLabel(b)],
    ["Based in", [b.location, workSetup(b)].filter(Boolean).join(", ")],
    ["Contact", contactLinks(ctx).length > 0 && <Contacts ctx={ctx} />],
    ["About", b.summary && <span className="block max-w-[65ch]">{b.summary}</span>],
  ];
  return (
    <div
      className={cn(
        frame,
        "pt-[calc(var(--site-section-y)*0.75*var(--site-space,1))] pb-[calc(var(--site-section-y)*var(--site-space,1))]",
      )}
    >
      <div className={cn(fitWithin, "pb-6")}>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Name ctx={ctx} max="clamp(2rem,4.5vw,3rem)" />
          <Actions ctx={ctx} />
        </div>
      </div>
      <dl className="border-t-[0.375rem] border-(--site-ink)">
        {rows
          .filter(([, value]) => value)
          .map(([term, value]) => (
            <div
              key={term}
              className="grid gap-1 border-b border-(--site-rule) py-3 leading-[1.6] sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-8"
            >
              <dt className="font-semibold">{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
      </dl>
    </div>
  );
}

/** The projects this reader can see elsewhere on the page. An introduction never shows work its view hides. */
const shownProjects = ({ profile }: SiteContext) =>
  profile.sections.includes("projects") ? profile.data.projects : [];

/** A cover's picture: the owner's own, else their first project with one. */
function coverPicture(ctx: SiteContext) {
  const own = ctx.profile.data.site.hero.image;
  if (own) return { src: mediaUrl(own), alt: "" };
  for (const p of shownProjects(ctx)) {
    const image = tileImage(p);
    if (image) return { src: image.src, alt: p.title };
  }
  return null;
}

/** The introduction to draw: the owner's choice, or the plain one while what it needs is missing. */
export function drawn(ctx: SiteContext): HeroLayout {
  const { layout, image } = ctx.profile.data.site.hero;
  if (layout === "photo" && !image) return "standard";
  if (layout === "cover" && !coverPicture(ctx)) return "standard";
  if (layout === "strip" && shownProjects(ctx).length === 0) return "standard";
  if (layout === "stage" && !ctx.art) return "standard";
  if (layout === "career" && shownCareer(ctx).length === 0) return "standard";
  return layout;
}

/** Always present: who this is, what they do, and the résumé and contact actions, in the design the owner chose. */
export function Hero({ ctx }: { ctx: SiteContext }) {
  const layout = drawn(ctx);
  const { surface, space: gap, enter } = ctx.profile.data.site.hero;
  return (
    <section
      id="top"
      aria-label="Introduction"
      data-section="hero"
      data-layout={layout}
      data-surface={surface}
      data-space={gap}
      data-enter={layout === "stage" || layout === "career" ? enter : undefined}
    >
      {layout === "standard" && <Standard ctx={ctx} />}
      {layout === "poster" && <Poster ctx={ctx} />}
      {layout === "photo" && <Portrait ctx={ctx} />}
      {layout === "cover" && <Cover ctx={ctx} {...coverPicture(ctx)!} />}
      {layout === "card" && <CardStage ctx={ctx} />}
      {layout === "strip" && <Strip ctx={ctx} projects={shownProjects(ctx)} />}
      {layout === "stage" && <Stage ctx={ctx} />}
      {layout === "career" && <Career ctx={ctx} />}
      {layout === "resume" && <FactSheet ctx={ctx} />}
    </section>
  );
}
