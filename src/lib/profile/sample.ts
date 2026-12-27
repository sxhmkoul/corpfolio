import { profileDataSchema, type ProfileData } from "./schema";

/** Example profile used for template previews and the demo page. */
export const sampleProfile: ProfileData = profileDataSchema.parse({
  basics: {
    name: "Ananya Rao",
    headline: "Product designer for fintech and B2B tools",
    location: "Bengaluru, India",
    remote: "hybrid",
    status: "both",
    summary:
      "Eight years designing payment flows, dashboards and onboarding for teams of 5 to 500. I work best where the product is complicated and the users are busy. Open to senior design roles, and taking a small number of freelance projects.",
    email: "ananya@example.com",
    phone: "+91 98450 00000",
    showPhone: false,
    links: [
      { id: "l1", label: "LinkedIn", url: "https://www.linkedin.com/in/example" },
      { id: "l2", label: "Dribbble", url: "https://dribbble.com/example" },
    ],
  },
  highlights: [
    { id: "h1", value: "38%", label: "fewer failed UPI payments after the checkout redesign" },
    { id: "h2", value: "2.1M", label: "monthly users on flows I designed" },
    { id: "h3", value: "11", label: "designers hired and mentored" },
  ],
  experience: [
    {
      id: "e1",
      company: "Northwind Pay",
      companyDescription: "A Series C payments company",
      confidential: true,
      role: "Lead product designer",
      start: "Apr 2022",
      end: "",
      location: "Bengaluru",
      bullets: [
        "Redesigned merchant checkout; failed payments fell 38% in two quarters.",
        "Built the design system now used by 4 product teams.",
        "Hired and mentored 11 designers.",
      ],
    },
    {
      id: "e2",
      company: "Ledgerline",
      companyDescription: "",
      confidential: false,
      role: "Senior product designer",
      start: "Jun 2019",
      end: "Mar 2022",
      location: "Pune",
      bullets: [
        "Owned onboarding for SME accounting; activation rose from 41% to 63%.",
        "Ran 40+ usability sessions with shop owners in 3 languages.",
      ],
    },
    {
      id: "e3",
      company: "Studio Kiln",
      companyDescription: "",
      confidential: false,
      role: "Product designer",
      start: "Jul 2017",
      end: "May 2019",
      location: "Mumbai",
      bullets: ["Designed web and mobile products for 12 agency clients."],
    },
  ],
  projects: [
    {
      id: "p1",
      title: "Checkout that survives bad networks",
      problem:
        "One in five merchant payments failed on slow mobile connections, and customers paid twice when they retried.",
      role: "Design lead, with 2 engineers and a PM",
      work: "Mapped every failure state, added a pending screen that checks payment status instead of asking people to retry, and rewrote error messages in plain Hindi and English.",
      outcome: "Failed payments down 38%; duplicate-payment tickets down 70%.",
      link: "",
      imageUrl: "",
      tags: ["Payments", "Mobile", "Research"],
      confidential: true,
    },
    {
      id: "p2",
      title: "Invoicing for kirana stores",
      problem: "Small shop owners kept accounts on paper and lost track of credit given to customers.",
      role: "Freelance, sole designer",
      work: "Designed a one-screen ledger with voice entry and WhatsApp reminders, tested in 9 shops.",
      outcome: "Pilot shops recovered 22% more outstanding credit in 3 months.",
      link: "https://example.com/case-study",
      imageUrl: "",
      tags: ["Freelance", "SME", "Voice"],
      confidential: false,
    },
    {
      id: "p3",
      kind: "repo",
      title: "Ledger voice parser",
      role: "Author and maintainer",
      link: "https://github.com/example/ledger-voice",
      repo: {
        description: "Turns spoken Hindi and English amounts into ledger entries, offline, in under 200 ms.",
        languages: ["TypeScript", "Kotlin"],
      },
      tags: ["Open source"],
    },
  ],
  services: [
    {
      id: "s1",
      name: "Product design sprint",
      description: "Two weeks from problem to tested prototype, for one core flow.",
      startingPrice: "From ₹2.5L",
      turnaround: "2 weeks",
    },
    {
      id: "s2",
      name: "UX audit",
      description: "A written review of your product's key flows, with fixes ranked by impact.",
      startingPrice: "From ₹60k",
      turnaround: "5 days",
    },
  ],
  testimonials: [
    {
      id: "t1",
      quote: "Ananya found the problem we had been arguing about for a year in her first week, then fixed it.",
      name: "Rahul Mehta",
      role: "Founder",
      company: "Khata Labs",
    },
  ],
  skills: ["Product design", "Design systems", "User research", "Figma", "Prototyping", "Payments", "Accessibility"],
  education: [
    {
      id: "ed1",
      school: "National Institute of Design",
      degree: "M.Des, Interaction Design",
      start: "2015",
      end: "2017",
    },
  ],
  certifications: [
    { id: "c1", name: "Certified Usability Analyst", issuer: "Human Factors International", year: "2019" },
  ],
  writing: [
    {
      id: "w1",
      url: "https://example.com/designing-for-bad-networks",
      title: "Designing payments for bad networks",
      description: "What a year of failed UPI payments taught us about pending states and plain-language errors.",
      source: "Medium",
    },
    {
      id: "w2",
      url: "https://example.com/talks/voice-ledgers",
      title: "Voice-first ledgers for small shops",
      description: "A talk on testing voice entry with nine kirana store owners.",
      source: "Design Week India",
    },
  ],
  // The demo shows every section in the recruiter view, so each layout and theme can be seen with real content.
  views: { recruiter: { hidden: [] } },
  site: {
    sections: [
      "highlights",
      "projects",
      "experience",
      "services",
      "testimonials",
      "skills",
      "writing",
      "education",
      "certifications",
      "contact",
    ].map((key) => ({ key, hidden: false })),
  },
});
