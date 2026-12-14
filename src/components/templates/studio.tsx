import { dateRange } from "@/lib/profile/views";
import { formatDate, prettyUrl, safeUrl, statusLabel, workSetup } from "@/lib/profile/format";
import { SECTION_LABELS, type SectionKey } from "@/lib/profile/schema";
import type { TemplateProps } from "./types";
import { ProjectImage } from "./project-image";

/**
 * Studio: for visual work. Oversized display name, projects as big panels
 * with images, a deep green field. The work is the hero.
 */
export function StudioTemplate({ profile, updatedAt, links, recipientNote }: TemplateProps) {
  const { data } = profile;
  // Contact and writing arrive with the section-based site; these designs have no place for them.
  const sections = profile.sections.filter((k) => k !== "contact" && k !== "writing");
  const b = data.basics;

  return (
    <div className="min-h-screen bg-[#0F3D33] [font-family:var(--font-studio)] text-[#EAF0EC]">
      <div className="mx-auto max-w-6xl px-5 pt-10 pb-24 sm:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4 text-[0.95rem] text-[#A9C2B8]">
          <span>{statusLabel(b)}</span>
          <span className="flex gap-5">
            <a className="text-[#EAF0EC] underline underline-offset-4" href={links.pdf}>
              Résumé PDF
            </a>
            <a className="text-[#EAF0EC] underline underline-offset-4" href={links.vcf}>
              Save contact
            </a>
          </span>
        </div>

        {recipientNote && <p className="mt-10 text-[#A9C2B8]">{recipientNote}</p>}

        <header className="mt-14 sm:mt-24">
          <h1 className="text-[clamp(3rem,11vw,9.5rem)] leading-[0.88] font-extrabold tracking-[-0.035em] break-words">
            {b.name}
          </h1>
          <div className="mt-10 grid gap-8 sm:grid-cols-[1.4fr_1fr]">
            <p className="max-w-[34rem] text-[1.3rem] leading-[1.45] sm:text-[1.55rem]">{b.headline}</p>
            <div className="space-y-1 text-[1rem] text-[#A9C2B8]">
              {[b.location, workSetup(b)].filter(Boolean).map((x) => (
                <p key={x}>{x}</p>
              ))}
              {b.email && (
                <p>
                  <a className="text-[#EAF0EC] underline underline-offset-4" href={`mailto:${b.email}`}>
                    {b.email}
                  </a>
                </p>
              )}
              {b.phone && <p>{b.phone}</p>}
              {b.links.map((l) => {
                const href = safeUrl(l.url);
                return href ? (
                  <p key={l.id}>
                    <a className="text-[#EAF0EC] underline underline-offset-4" href={href} rel="noopener noreferrer me">
                      {l.label || prettyUrl(l.url)}
                    </a>
                  </p>
                ) : null;
              })}
            </div>
          </div>
          {b.summary && <p className="mt-10 max-w-[40rem] text-[1.1rem] leading-[1.65] text-[#CFDCD5]">{b.summary}</p>}
        </header>

        {sections.map((key) => (
          <section key={key} className="mt-24" aria-labelledby={`s-${key}`}>
            <h2 id={`s-${key}`} className="border-b border-[#2E5C50] pb-3 text-[1.6rem] font-bold tracking-[-0.01em]">
              {SECTION_LABELS[key]}
            </h2>
            <div className="mt-8">{renderSection(key, profile)}</div>
          </section>
        ))}

        <footer className="mt-24 text-[0.9rem] text-[#7FA396]">Last updated {formatDate(updatedAt)}</footer>
      </div>
    </div>
  );
}

function renderSection(key: SectionKey, { data }: TemplateProps["profile"]) {
  switch (key) {
    case "highlights":
      return (
        <dl className="grid gap-10 sm:grid-cols-3">
          {data.highlights.map((h) => (
            <div key={h.id}>
              <dt className="text-[clamp(2.6rem,6vw,4.5rem)] leading-none font-extrabold tracking-[-0.03em] text-[#F2C75C]">
                {h.value}
              </dt>
              <dd className="mt-3 text-[1.05rem] leading-snug text-[#CFDCD5]">{h.label}</dd>
            </div>
          ))}
        </dl>
      );
    case "projects":
      return (
        <div className="space-y-16">
          {data.projects.map((p, i) => {
            const href = safeUrl(p.link);
            const img = safeUrl(p.imageUrl);
            return (
              <article
                key={p.id}
                className={`grid items-start gap-8 lg:grid-cols-2 ${i % 2 ? "lg:[&>*:first-child]:order-2" : ""}`}
              >
                <div className="aspect-[4/3] overflow-hidden rounded-[2px] bg-[#174B3F]">
                  {img ? (
                    <ProjectImage src={img} alt="" fallback={<TitlePanel title={p.title} />} />
                  ) : (
                    <TitlePanel title={p.title} />
                  )}
                </div>
                <div>
                  <h3 className="text-[1.9rem] leading-[1.1] font-bold tracking-[-0.015em]">{p.title}</h3>
                  {p.tags.length > 0 && <p className="mt-3 text-[0.95rem] text-[#A9C2B8]">{p.tags.join(" / ")}</p>}
                  {p.problem && <p className="mt-5 text-[1.05rem] leading-[1.6] text-[#CFDCD5]">{p.problem}</p>}
                  {p.work && <p className="mt-3 text-[1.05rem] leading-[1.6]">{p.work}</p>}
                  {p.outcome && (
                    <p className="mt-5 border-l-2 border-[#F2C75C] pl-4 text-[1.1rem] leading-snug font-semibold">
                      {p.outcome}
                    </p>
                  )}
                  {p.role && <p className="mt-4 text-[0.95rem] text-[#A9C2B8]">{p.role}</p>}
                  {href && (
                    <a className="mt-5 inline-block underline underline-offset-4" href={href} rel="noopener noreferrer">
                      See the project
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      );
    case "experience":
      return (
        <div className="divide-y divide-[#2E5C50]">
          {data.experience.map((e) => (
            <div key={e.id} className="grid gap-2 py-6 sm:grid-cols-[1fr_2fr]">
              <div>
                <p className="text-[1.2rem] font-bold">{e.company}</p>
                <p className="text-[0.95rem] text-[#A9C2B8]">{dateRange(e.start, e.end)}</p>
              </div>
              <div>
                <p className="text-[1.1rem]">{e.role}</p>
                {e.bullets.filter(Boolean).length > 0 && (
                  <ul className="mt-2 space-y-1.5 text-[1rem] leading-[1.6] text-[#CFDCD5]">
                    {e.bullets.filter(Boolean).map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ))}
        </div>
      );
    case "services":
      return (
        <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {data.services.map((s) => (
            <div key={s.id} className="border-t-2 border-[#EAF0EC] pt-4">
              <h3 className="text-[1.4rem] font-bold">{s.name}</h3>
              <p className="mt-2 text-[1.05rem] leading-[1.6] text-[#CFDCD5]">{s.description}</p>
              <p className="mt-3 font-semibold text-[#F2C75C]">
                {[s.startingPrice, s.turnaround].filter(Boolean).join(", ")}
              </p>
            </div>
          ))}
        </div>
      );
    case "testimonials":
      return (
        <div className="space-y-12">
          {data.testimonials.map((t) => (
            <figure key={t.id} className="max-w-[48rem]">
              <blockquote className="text-[clamp(1.5rem,3vw,2.2rem)] leading-[1.25] font-semibold tracking-[-0.01em]">
                “{t.quote}”
              </blockquote>
              <figcaption className="mt-4 text-[#A9C2B8]">
                {[t.name, t.role, t.company].filter(Boolean).join(", ")}
              </figcaption>
            </figure>
          ))}
        </div>
      );
    case "skills":
      return (
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-[1.3rem] font-semibold">
          {data.skills.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      );
    case "education":
      return (
        <ul className="space-y-3 text-[1.1rem]">
          {data.education.map((e) => (
            <li key={e.id}>
              {e.degree}, {e.school} <span className="text-[#A9C2B8]">{dateRange(e.start, e.end)}</span>
            </li>
          ))}
        </ul>
      );
    case "certifications":
      return (
        <ul className="space-y-2 text-[1.1rem]">
          {data.certifications.map((c) => (
            <li key={c.id}>
              {c.name} <span className="text-[#A9C2B8]">{[c.issuer, c.year].filter(Boolean).join(", ")}</span>
            </li>
          ))}
        </ul>
      );
  }
}

function TitlePanel({ title }: { title: string }) {
  return (
    // The title is repeated beside the panel, so the panel is decoration for screen readers.
    <div
      aria-hidden
      className="flex h-full items-end p-6 text-[clamp(1.8rem,4vw,3rem)] leading-[0.95] font-extrabold tracking-[-0.02em] break-words text-[#6AA591]"
    >
      {title}
    </div>
  );
}
