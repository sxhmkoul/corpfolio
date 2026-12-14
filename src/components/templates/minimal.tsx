import { dateRange } from "@/lib/profile/views";
import { formatDate, prettyUrl, safeUrl, statusLabel, workSetup } from "@/lib/profile/format";
import { SECTION_LABELS, type SectionKey } from "@/lib/profile/schema";
import type { TemplateProps } from "./types";

/** Minimal: text first, set like a good letter. Serif, one column, generous leading. */
export function MinimalTemplate({ profile, updatedAt, links, recipientNote }: TemplateProps) {
  const { data } = profile;
  // Contact and writing arrive with the section-based site; these designs have no place for them.
  const sections = profile.sections.filter((k) => k !== "contact" && k !== "writing");
  const b = data.basics;
  const facts = [b.location, workSetup(b)].filter(Boolean).join(", ");

  return (
    <div className="min-h-screen bg-[#F7F8F6] [font-family:var(--font-minimal)] text-[#1C2229]">
      <article className="mx-auto max-w-[38rem] px-6 pt-16 pb-24 sm:pt-24">
        {recipientNote && <p className="mb-10 text-[0.95rem] text-[#5D6670] italic">{recipientNote}</p>}

        <header>
          <h1 className="text-[2.6rem] leading-[1.1] font-medium tracking-[-0.01em] sm:text-[3.2rem]">{b.name}</h1>
          {b.headline && <p className="mt-3 text-[1.35rem] leading-snug text-[#3A434D]">{b.headline}</p>}
          <p className="mt-5 text-[1rem] text-[#5D6670]">
            {statusLabel(b)}
            {facts && <>. {facts}</>}
          </p>
          {b.summary && <p className="mt-8 text-[1.15rem] leading-[1.7]">{b.summary}</p>}

          <nav aria-label="Contact" className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[1rem]">
            {b.email && (
              <a
                className="underline decoration-[#9AA3AC] underline-offset-4 hover:decoration-current"
                href={`mailto:${b.email}`}
              >
                {b.email}
              </a>
            )}
            {b.phone && (
              <a
                className="underline decoration-[#9AA3AC] underline-offset-4 hover:decoration-current"
                href={`tel:${b.phone.replace(/\s/g, "")}`}
              >
                {b.phone}
              </a>
            )}
            {b.links.map((l) => {
              const href = safeUrl(l.url);
              return href ? (
                <a
                  key={l.id}
                  className="underline decoration-[#9AA3AC] underline-offset-4 hover:decoration-current"
                  href={href}
                  rel="noopener noreferrer me"
                >
                  {l.label || prettyUrl(l.url)}
                </a>
              ) : null;
            })}
          </nav>
          <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[0.95rem]">
            <a className="font-medium text-[#0D5C48] underline underline-offset-4" href={links.pdf}>
              Download résumé (PDF)
            </a>
            <a className="font-medium text-[#0D5C48] underline underline-offset-4" href={links.vcf}>
              Save contact
            </a>
          </p>
        </header>

        {sections.map((key) => (
          <section key={key} className="mt-16" aria-labelledby={`s-${key}`}>
            <h2 id={`s-${key}`} className="text-[1.05rem] font-semibold text-[#5D6670] italic">
              {SECTION_LABELS[key]}
            </h2>
            <div className="mt-5">{renderSection(key, profile)}</div>
          </section>
        ))}

        <footer className="mt-20 border-t border-[#D9DDD8] pt-6 text-[0.9rem] text-[#5D6670]">
          Last updated {formatDate(updatedAt)}
        </footer>
      </article>
    </div>
  );
}

function renderSection(key: SectionKey, { data }: TemplateProps["profile"]) {
  switch (key) {
    case "highlights":
      return (
        <ul className="space-y-3 text-[1.1rem] leading-relaxed">
          {data.highlights.map((h) => (
            <li key={h.id}>
              <strong className="font-semibold">{h.value}</strong> {h.label}
            </li>
          ))}
        </ul>
      );
    case "experience":
      return (
        <div className="space-y-9">
          {data.experience.map((e) => (
            <div key={e.id}>
              <h3 className="text-[1.2rem] leading-snug font-semibold">
                {e.role}, {e.company}
              </h3>
              <p className="mt-1 text-[0.95rem] text-[#5D6670]">
                {[dateRange(e.start, e.end), e.location].filter(Boolean).join(", ")}
              </p>
              {e.bullets.length > 0 && (
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[1.05rem] leading-[1.65] marker:text-[#9AA3AC]">
                  {e.bullets.filter(Boolean).map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      );
    case "projects":
      return (
        <div className="space-y-12">
          {data.projects.map((p) => {
            const href = safeUrl(p.link);
            return (
              <div key={p.id}>
                <h3 className="text-[1.3rem] leading-snug font-semibold">{p.title}</h3>
                {p.role && <p className="mt-1 text-[0.95rem] text-[#5D6670] italic">{p.role}</p>}
                <dl className="mt-4 space-y-3 text-[1.05rem] leading-[1.65]">
                  {p.problem && <Row term="The problem" text={p.problem} />}
                  {p.work && <Row term="What I did" text={p.work} />}
                  {p.outcome && <Row term="Result" text={p.outcome} strong />}
                </dl>
                {href && (
                  <a className="mt-3 inline-block underline underline-offset-4" href={href} rel="noopener noreferrer">
                    Read the full case study
                  </a>
                )}
              </div>
            );
          })}
        </div>
      );
    case "services":
      return (
        <div className="space-y-6">
          {data.services.map((s) => (
            <div key={s.id}>
              <h3 className="text-[1.15rem] font-semibold">{s.name}</h3>
              {s.description && <p className="mt-1 text-[1.05rem] leading-[1.65]">{s.description}</p>}
              <p className="mt-1 text-[0.95rem] text-[#5D6670]">
                {[s.startingPrice, s.turnaround].filter(Boolean).join(", ")}
              </p>
            </div>
          ))}
        </div>
      );
    case "testimonials":
      return (
        <div className="space-y-8">
          {data.testimonials.map((t) => (
            <figure key={t.id}>
              <blockquote className="text-[1.2rem] leading-[1.6] italic">“{t.quote}”</blockquote>
              <figcaption className="mt-2 text-[0.95rem] text-[#5D6670]">
                {[t.name, t.role, t.company].filter(Boolean).join(", ")}
              </figcaption>
            </figure>
          ))}
        </div>
      );
    case "skills":
      return <p className="text-[1.1rem] leading-[1.7]">{data.skills.join(", ")}</p>;
    case "education":
      return (
        <ul className="space-y-3 text-[1.05rem]">
          {data.education.map((e) => (
            <li key={e.id}>
              <span className="font-semibold">{e.degree}</span>, {e.school}
              <span className="text-[#5D6670]"> {dateRange(e.start, e.end)}</span>
            </li>
          ))}
        </ul>
      );
    case "certifications":
      return (
        <ul className="space-y-2 text-[1.05rem]">
          {data.certifications.map((c) => (
            <li key={c.id}>
              {c.name}
              <span className="text-[#5D6670]">
                {[c.issuer, c.year]
                  .filter(Boolean)
                  .map((x) => `, ${x}`)
                  .join("")}
              </span>
            </li>
          ))}
        </ul>
      );
  }
}

function Row({ term, text, strong }: { term: string; text: string; strong?: boolean }) {
  return (
    <div>
      <dt className="inline font-semibold">{term}. </dt>
      <dd className={`inline ${strong ? "font-medium" : ""}`}>{text}</dd>
    </div>
  );
}
