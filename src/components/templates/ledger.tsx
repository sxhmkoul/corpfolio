import { dateRange } from "@/lib/profile/views";
import { formatDate, prettyUrl, safeUrl, statusLabel, workSetup } from "@/lib/profile/format";
import { SECTION_LABELS, type SectionKey } from "@/lib/profile/schema";
import type { TemplateProps } from "./types";

/**
 * Ledger: dense and factual, for sales, finance, ops and corporate roles.
 * A fixed fact column on the left, a tight record on the right, tabular figures.
 */
export function LedgerTemplate({ profile, updatedAt, links, recipientNote }: TemplateProps) {
  const { data } = profile;
  // Contact and writing arrive with the section-based site; these designs have no place for them.
  const sections = profile.sections.filter((k) => k !== "contact" && k !== "writing");
  const b = data.basics;
  const facts: [string, string][] = [
    ["Status", statusLabel(b)],
    ["Based in", b.location],
    ["Works", workSetup(b)],
    ["Email", b.email],
    ["Phone", b.phone],
  ].filter((f): f is [string, string] => Boolean(f[1]));

  return (
    <div className="min-h-screen bg-white [font-family:var(--font-ledger)] text-[#16202C] [font-variant-numeric:tabular-nums]">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[17rem_1fr] lg:gap-14 lg:py-16">
        <aside className="lg:sticky lg:top-10 lg:self-start">
          <h1 className="text-[2.1rem] leading-[1.05] font-semibold tracking-[-0.01em]">{b.name}</h1>
          <p className="mt-2 text-[1.05rem] leading-snug text-[#45505C]">{b.headline}</p>

          <dl className="mt-6 divide-y divide-[#E3E7EB] border-y border-[#E3E7EB] text-[0.95rem]">
            {facts.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[5.5rem_1fr] gap-2 py-2">
                <dt className="text-[#6B7580]">{k}</dt>
                <dd className="break-words">
                  {k === "Email" ? (
                    <a className="underline underline-offset-2" href={`mailto:${v}`}>
                      {v}
                    </a>
                  ) : (
                    v
                  )}
                </dd>
              </div>
            ))}
            {b.links.map((l) => {
              const href = safeUrl(l.url);
              return href ? (
                <div key={l.id} className="grid grid-cols-[5.5rem_1fr] gap-2 py-2">
                  <dt className="text-[#6B7580]">{l.label || "Link"}</dt>
                  <dd className="break-words">
                    <a className="underline underline-offset-2" href={href} rel="noopener noreferrer me">
                      {prettyUrl(l.url)}
                    </a>
                  </dd>
                </div>
              ) : null;
            })}
          </dl>

          <div className="mt-5 flex flex-col gap-2">
            <a
              href={links.pdf}
              className="rounded-[3px] bg-[#16202C] px-4 py-2.5 text-center text-[0.95rem] font-medium text-white hover:bg-[#0D5C48]"
            >
              Download résumé (PDF)
            </a>
            <a
              href={links.vcf}
              className="rounded-[3px] border border-[#C9D0D6] px-4 py-2.5 text-center text-[0.95rem] font-medium hover:border-[#16202C]"
            >
              Save contact
            </a>
          </div>
          <p className="mt-5 text-[0.85rem] text-[#6B7580]">Last updated {formatDate(updatedAt)}</p>
        </aside>

        <main>
          {recipientNote && (
            <p className="mb-6 border-l-2 border-[#0D5C48] pl-3 text-[0.95rem] text-[#45505C]">{recipientNote}</p>
          )}
          {b.summary && <p className="max-w-[65ch] text-[1.1rem] leading-[1.6]">{b.summary}</p>}
          {sections.map((key) => (
            <section key={key} className="mt-10 first:mt-0" aria-labelledby={`s-${key}`}>
              <h2 id={`s-${key}`} className="border-b-2 border-[#16202C] pb-1.5 text-[1.05rem] font-semibold">
                {SECTION_LABELS[key]}
              </h2>
              <div className="mt-4">{renderSection(key, profile)}</div>
            </section>
          ))}
        </main>
      </div>
    </div>
  );
}

function renderSection(key: SectionKey, { data }: TemplateProps["profile"]) {
  switch (key) {
    case "highlights":
      return (
        <table className="w-full text-left">
          <tbody className="divide-y divide-[#E3E7EB]">
            {data.highlights.map((h) => (
              <tr key={h.id}>
                <td className="w-28 py-2.5 pr-4 align-top text-[1.5rem] leading-none font-semibold text-[#0D5C48]">
                  {h.value}
                </td>
                <td className="py-2.5 align-top text-[1rem] leading-snug">{h.label}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    case "experience":
      return (
        <div className="space-y-6">
          {data.experience.map((e) => (
            <div key={e.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <h3 className="text-[1.1rem] font-semibold">
                  {e.role}, {e.company}
                </h3>
                <span className="text-[0.95rem] text-[#6B7580]">{dateRange(e.start, e.end)}</span>
              </div>
              {e.location && <p className="text-[0.9rem] text-[#6B7580]">{e.location}</p>}
              {e.bullets.filter(Boolean).length > 0 && (
                <ul className="mt-2 list-[square] space-y-1 pl-5 text-[1rem] leading-[1.5] marker:text-[#9AA4AE]">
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
        <div className="space-y-6">
          {data.projects.map((p) => {
            const href = safeUrl(p.link);
            return (
              <div key={p.id} className="grid gap-x-6 gap-y-1 sm:grid-cols-[1fr_14rem]">
                <div>
                  <h3 className="text-[1.1rem] font-semibold">{p.title}</h3>
                  <p className="mt-1 max-w-[65ch] text-[1rem] leading-[1.5]">
                    {[p.problem, p.work].filter(Boolean).join(" ")}
                  </p>
                  {href && (
                    <a
                      className="mt-1 inline-block text-[0.95rem] underline underline-offset-2"
                      href={href}
                      rel="noopener noreferrer"
                    >
                      Details
                    </a>
                  )}
                </div>
                <div className="text-[0.95rem] sm:border-l sm:border-[#E3E7EB] sm:pl-4">
                  {p.outcome && <p className="font-semibold text-[#0D5C48]">{p.outcome}</p>}
                  {p.role && <p className="mt-1 text-[#6B7580]">{p.role}</p>}
                </div>
              </div>
            );
          })}
        </div>
      );
    case "services":
      return (
        <table className="w-full text-left text-[1rem]">
          <thead className="text-[0.9rem] text-[#6B7580]">
            <tr>
              <th className="py-1.5 pr-4 font-normal">Service</th>
              <th className="py-1.5 pr-4 font-normal">Price</th>
              <th className="py-1.5 font-normal">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3E7EB] border-t border-[#E3E7EB]">
            {data.services.map((s) => (
              <tr key={s.id}>
                <td className="py-2.5 pr-4 align-top">
                  <span className="font-semibold">{s.name}</span>
                  <br />
                  <span className="text-[0.95rem] text-[#45505C]">{s.description}</span>
                </td>
                <td className="py-2.5 pr-4 align-top whitespace-nowrap">{s.startingPrice}</td>
                <td className="py-2.5 align-top whitespace-nowrap">{s.turnaround}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    case "testimonials":
      return (
        <div className="space-y-4">
          {data.testimonials.map((t) => (
            <figure key={t.id} className="border-l-2 border-[#C9D0D6] pl-4">
              <blockquote className="text-[1.05rem] leading-[1.55]">“{t.quote}”</blockquote>
              <figcaption className="mt-1 text-[0.9rem] text-[#6B7580]">
                {[t.name, t.role, t.company].filter(Boolean).join(", ")}
              </figcaption>
            </figure>
          ))}
        </div>
      );
    case "skills":
      return <p className="max-w-[65ch] text-[1rem] leading-[1.6]">{data.skills.join(", ")}</p>;
    case "education":
      return (
        <ul className="space-y-1.5 text-[1rem]">
          {data.education.map((e) => (
            <li key={e.id} className="flex flex-wrap justify-between gap-x-4">
              <span>
                <span className="font-semibold">{e.degree}</span>, {e.school}
              </span>
              <span className="text-[#6B7580]">{dateRange(e.start, e.end)}</span>
            </li>
          ))}
        </ul>
      );
    case "certifications":
      return (
        <ul className="space-y-1.5 text-[1rem]">
          {data.certifications.map((c) => (
            <li key={c.id} className="flex flex-wrap justify-between gap-x-4">
              <span>
                {c.name}
                {c.issuer && `, ${c.issuer}`}
              </span>
              <span className="text-[#6B7580]">{c.year}</span>
            </li>
          ))}
        </ul>
      );
  }
}
