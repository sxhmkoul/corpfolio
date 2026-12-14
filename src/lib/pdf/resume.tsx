import "server-only";
import { Document, Link, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { SECTION_LABELS, type SectionKey } from "@/lib/profile/schema";
import { prettyUrl, safeUrl, workSetup } from "@/lib/profile/format";
import { dateRange, type VisibleProfile } from "@/lib/profile/views";

/**
 * A plain, single-column résumé. Built for applicant tracking systems:
 * real selectable text, standard section names, no tables or columns,
 * no images. Always free.
 */

const ink = "#0A0A0A";
const slate = "#525252";

const s = StyleSheet.create({
  page: {
    paddingVertical: 40,
    paddingHorizontal: 48,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: ink,
    lineHeight: 1.4,
  },
  name: { fontFamily: "Helvetica-Bold", fontSize: 20, lineHeight: 1.2 },
  headline: { fontSize: 11.5, marginTop: 4 },
  contact: { fontSize: 9.5, color: slate, marginTop: 6 },
  summary: { marginTop: 10 },
  section: { marginTop: 14 },
  h2: {
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
    borderBottomWidth: 0.75,
    borderBottomColor: ink,
    paddingBottom: 2,
    marginBottom: 6,
  },
  itemTitle: { fontFamily: "Helvetica-Bold", fontSize: 10.5 },
  meta: { color: slate, fontSize: 9.5 },
  item: { marginBottom: 8 },
  bullet: { flexDirection: "row", marginTop: 2 },
  bulletDot: { width: 10 },
  bulletText: { flex: 1 },
  link: { color: ink, textDecoration: "none" },
});

// The PDF section order: a résumé reads best with experience near the top.
const PDF_ORDER: SectionKey[] = [
  "highlights",
  "experience",
  "projects",
  "services",
  "skills",
  "education",
  "certifications",
  "testimonials",
];

export async function renderResumePdf(profile: VisibleProfile, pageUrl: string) {
  const { data } = profile;
  const b = data.basics;
  const sections = PDF_ORDER.filter((k) => profile.sections.includes(k));
  const contact = [b.email, b.phone, b.location, workSetup(b), prettyUrl(pageUrl)].filter(Boolean);
  const links = b.links.map((l) => ({ ...l, href: safeUrl(l.url) })).filter((l) => l.href);

  const doc = (
    <Document title={`${b.name} résumé`} author={b.name} creator="Corpfolio" producer="Corpfolio">
      <Page size="A4" style={s.page}>
        <Text style={s.name}>{b.name}</Text>
        {b.headline ? <Text style={s.headline}>{b.headline}</Text> : null}
        <Text style={s.contact}>{contact.join("  |  ")}</Text>
        {links.length > 0 ? (
          <Text style={s.contact}>
            {links.map((l, i) => (
              <Text key={l.id}>
                {i > 0 ? "  |  " : ""}
                <Link src={l.href!} style={s.link}>{`${l.label ? `${l.label}: ` : ""}${prettyUrl(l.url)}`}</Link>
              </Text>
            ))}
          </Text>
        ) : null}
        {b.summary ? <Text style={s.summary}>{b.summary}</Text> : null}

        {sections.map((key) => (
          <View key={key} style={s.section}>
            <Text style={s.h2}>{key === "highlights" ? "Key results" : SECTION_LABELS[key]}</Text>
            {renderSection(key, profile)}
          </View>
        ))}
      </Page>
    </Document>
  );

  return renderToBuffer(doc);
}

function Bullet({ children }: { children: string }) {
  return (
    <View style={s.bullet} wrap={false}>
      <Text style={s.bulletDot}>•</Text>
      <Text style={s.bulletText}>{children}</Text>
    </View>
  );
}

function renderSection(key: SectionKey, { data }: VisibleProfile) {
  switch (key) {
    case "highlights":
      return data.highlights.map((h) => <Bullet key={h.id}>{`${h.value} ${h.label}`}</Bullet>);
    case "experience":
      return data.experience.map((e) => (
        <View key={e.id} style={s.item}>
          <Text style={s.itemTitle}>{`${e.role}, ${e.company}`}</Text>
          <Text style={s.meta}>{[dateRange(e.start, e.end), e.location].filter(Boolean).join("  |  ")}</Text>
          {e.bullets.filter(Boolean).map((t, i) => (
            <Bullet key={i}>{t}</Bullet>
          ))}
        </View>
      ));
    case "projects":
      return data.projects.map((p) => (
        <View key={p.id} style={s.item}>
          <Text style={s.itemTitle}>{p.title}</Text>
          {p.role ? <Text style={s.meta}>{p.role}</Text> : null}
          {[p.problem, p.work].filter(Boolean).length ? (
            <Text>{[p.problem, p.work].filter(Boolean).join(" ")}</Text>
          ) : null}
          {p.outcome ? <Text>{`Result: ${p.outcome}`}</Text> : null}
        </View>
      ));
    case "services":
      return data.services.map((sv) => (
        <View key={sv.id} style={s.item}>
          <Text style={s.itemTitle}>{sv.name}</Text>
          {sv.description ? <Text>{sv.description}</Text> : null}
          {sv.startingPrice || sv.turnaround ? (
            <Text style={s.meta}>{[sv.startingPrice, sv.turnaround].filter(Boolean).join("  |  ")}</Text>
          ) : null}
        </View>
      ));
    case "testimonials":
      return data.testimonials.map((t) => (
        <View key={t.id} style={s.item}>
          <Text>{`"${t.quote}"`}</Text>
          <Text style={s.meta}>{[t.name, t.role, t.company].filter(Boolean).join(", ")}</Text>
        </View>
      ));
    case "skills":
      return <Text>{data.skills.join(", ")}</Text>;
    case "education":
      return data.education.map((e) => (
        <View key={e.id} style={s.item}>
          <Text style={s.itemTitle}>{e.degree}</Text>
          <Text style={s.meta}>{[e.school, dateRange(e.start, e.end)].filter(Boolean).join("  |  ")}</Text>
        </View>
      ));
    case "certifications":
      return data.certifications.map((c) => (
        <Text key={c.id}>{[c.name, c.issuer, c.year].filter(Boolean).join(", ")}</Text>
      ));
  }
}
