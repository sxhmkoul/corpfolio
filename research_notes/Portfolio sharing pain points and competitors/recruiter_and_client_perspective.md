# Recruiter, Hiring Manager and Freelance Client Perspective: How Readers Consume Portfolio / Profile Links

Research date: 2026-12-13. Scope: the reader side (recruiters, hiring managers, freelance clients). Evidence quality varies a lot. Many of the "surveys" come from vendors that sell portfolio, resume or ATS products, so each one is labelled. DATA = a survey or measured platform data. OPINION = advice, an anecdote or a forum post.

## Q1. Do recruiters actually click portfolio / personal-site links? How long do they spend? On what device?

### Takeaway
Design hiring managers clearly do open portfolios, and they spend minutes, not hours. 65% spend under 4 minutes on a first open (UXfolio 2026, vendor data). In engineering the evidence is mixed. Side projects and portfolios are the top non-interview signal for engineering leaders (CodePath 2025), but an older informal poll found that a personal website adds little. I found no reliable recent data on how often generalist recruiters click links, or on mobile vs desktop.

### Cited Findings
- DATA (vendor; UXfolio "State of UX Portfolios 2026", published 2026-11-27). Sample: 100+ hiring decision-makers plus 8 interviews. 78% rely on the portfolio and case studies to judge fit, more than on the CV or past employers. 65% spend under four minutes on a portfolio the first time they open it. 72% prefer a portfolio website over other formats. Of those, 46% say a website feels more professional and 43% say they don't have to download anything. Caveat: UXfolio sells portfolio software, and recruitment and weighting are not disclosed. — [UXfolio blog](https://blog.uxfol.io/?p=632413)
- DATA (small, qualitative). 5 of 8 interviewees in the UXfolio study said they review portfolios on their phones. No survey-wide device figure was published. — [UXfolio blog](https://blog.uxfol.io/?p=632413)
- DATA (CodePath survey of 200+ engineering leaders, reported Dec 2025). Signals that matter most outside the interview: side projects/portfolios 38%, internship experience 35%, public code portfolios such as GitHub 34%, degree 23%, school prestige 17%, credentialing programs 4%. — [Fortune](https://www.fortune.com/2025/12/18/tech-hiring-slow-but-not-fully-stalled-exclusive-codepath-data-new-secret-to-land-tech-role)
- DATA (informal, self-selected, 2021, OLDER). Profy.dev Google Forms poll of 60+ React hiring managers. The author says "the overwhelming majority of hiring managers look at your website", but most said not having a website would barely lower a junior candidate's chances. Many answered "it depends". GitHub projects were seen as stronger because interviewers can probe technical decisions. — [DEV Community / Profy.dev](https://dev.to/profydev/this-survey-among-60-hiring-managers-reveals-don-t-waste-your-time-on-a-react-portfolio-website-17ge)
- DATA (vendor, Format.com). 71% of employers agree or strongly agree that portfolio quality influences their hiring decision. Only 5% of respondents were recruiters; most were hiring managers. Survey date not confirmed. — [Format magazine](https://format.com/magazine/how-to-create-portfolio-hired-design-jobs)
- DATA (academic, older, undated in results). In an ePortfolio study, recruiters with less than 2 years of experience were significantly more likely to visit ePortfolio links than recruiters with 3 or more years. — [ERIC](https://files.eric.ed.gov/fulltext/EJ1159830.pdf)
- DATA (2025, Jobseeker survey of 1,013 HR professionals in 59 countries; vendor). Most decide in about 30 seconds whether a resume deserves a closer look. After that first pass, a resume gets about 11.5 minutes, and interviewed candidates get about 1h22m of review in total. The survey did not ask about portfolio links. — [Jobseeker](https://www.jobseeker.com/en/resume/articles/hr-trends-hiring-statistics)
- DATA (2018, OLDER; Ladders eye-tracking, vendor). Recruiters' initial resume skim averaged 7.4 seconds, up from 6 seconds in the 2012 study of 30 recruiters. Simple layouts with clear sections and bold titles did better. Cluttered, multi-column layouts and keyword stuffing did worse. — [HR Dive](https://www.hrdive.com/news/eye-tracking-study-shows-recruiters-look-at-resumes-for-74-seconds/541582/); [Ladders PDF](https://www.bu.edu/com/files/2018/10/TheLadders-EyeTracking-StudyC2.pdf)
- OPINION. Some hiring managers say portfolios help most with early-career UX candidates and matter less after several years of experience. — [UXbooth](https://uxbooth.com/?p=45735)
- OPINION. NN/g: hiring managers very rarely read a whole portfolio word for word, so a few strong projects are recommended. — [NN/g](https://nngroup.com/articles/ux-design-portfolios/)
- DATA (OLDER, 2014). Jobvite: recruiters "use mobile to evaluate candidates anytime, anywhere". This is the most recent recruiter-side mobile statistic I could find. — [Jobvite 2014 via SHRM](https://www.shrm.org/content/dam/en/shrm/topics-tools/news/technology/Jobvite_SocialRecruiting_Survey2014.pdf)

### Inferences
- The link is read as a second-stage artifact. The resume or the message gets a 7 to 30 second triage first. The profile link is opened only if that triage passes, and then gets a few minutes. So the top of the shared page has to restate the 30-second triage facts.
- Design and creative roles treat the portfolio as central. For engineering, recruiters and hiring managers value proof of work (projects, code) but not a polished personal site. A profile product for engineers should surface links to real work (repos, shipped products), not decoration.
- Mobile viewing is plausible for some reviewers (5 of 8 interviewees) but not quantified. Build mobile-first anyway, because the cost of a bad mobile page is high and the evidence points that way.
- Junior recruiters click more (older academic data). A senior recruiter may never click, so the key facts must also survive in a PDF or plain-text form.

### Gaps
- I found no reliable 2023-2026 data on the share of generalist (non-design) recruiters who click portfolio or personal-site links. The figures circulating in blogs ("78% of recruiters value portfolios", "a 2023 LinkedIn survey") could not be traced to a primary source.
- I found no current recruiter-side mobile vs desktop split. The Criteria Corp article that asked this question did not show its figures in the results.
- I found no measured dwell-time data for personal sites outside design.

## Q2. What do they look for first?

### Takeaway
Work experience comes first: titles, companies and tenure, then skills and quantified achievements. Location and job title act as hard filters in sourcing. Work authorization and location are typically ATS knockout questions. I found no survey that ranks availability, notice period or salary in the first look.

### Cited Findings
- DATA (Jobseeker 2025, n=1,013 HR pros; vendor). First checks: work experience 82.6%, skills 63.7%, educational background match 37.7%, quantifiable achievements 32.5%. Only 7.9% look at hobbies. 80.1% prefer bullet points over paragraphs. — [Jobseeker](https://www.jobseeker.com/en/resume/articles/hr-trends-hiring-statistics)
- DATA (Novorésumé, 200+ HR professionals; vendor; date not verified). 79.4% of hiring managers check the work experience section first. — [Novorésumé](https://novoresume.com/career-blog/hr-survey)
- DATA (Pin, 2026, recruiter sourcing searches; vendor). When recruiters add a job title to a search, they mark it as a hard requirement 95% of the time. An added location gets the same treatment 90.8% of the time. — [Pin](https://www.pin.com/blog/recruiter-search-behavior-study/)
- OPINION. A Microsoft recruiter (quoted by Huntr) scans companies, title and tenure first. — [Huntr](https://huntr.co/blog/what-recruiters-actually-do-with-your-resume)
- OPINION / practice description. ATS knockout questions often cover work authorization and location, and a "no" can trigger automatic rejection. — [Jobscan](https://www.jobscan.co/blog/what-corporate-recruiters-want/)
- DATA (vendor, UXfolio 2026). In portfolios, 73% open the project closest to the role, and about a third simply open the first project listed. 71% say three or four case studies is the right number. — [UXfolio blog](https://blog.uxfol.io/?p=632413)
- DATA (OLDER 2018 Ladders). Clear section headings and bolded job titles hold attention. — [HR Dive](https://www.hrdive.com/news/eye-tracking-study-shows-recruiters-look-at-resumes-for-74-seconds/541582/)

### Inferences
- Above the fold, a shareable profile should show: name, current title and company, years or seniority, location plus remote/relocation preference, work authorization (optional, user-controlled), availability or notice, a contact action, and 2 to 3 quantified impact bullets. These map directly to what recruiters check first and to common knockout criteria.
- Project ordering matters. Readers open the most role-relevant project, or just the first one. Per-recipient or per-role ordering of projects would be a valuable feature.
- Salary expectations are a sensitive field. Make them optional and private by default (my inference; no data found).

### Gaps
- I found no survey quantifying how important availability, notice period, salary expectations or work authorization are at first glance. I also found no current, citable list of the fields from the Ladders 2012/2018 studies.

## Q3. What frustrates them?

### Takeaway
The best quantified frustrations are from UXfolio's 2026 vendor study. Broken links stop 75% of reviewers. Password-protected portfolios without a supplied password stop 61%. Heavy animation and scroll effects stop 35%. Low visual quality is a red flag for 55%. Recruiters also dislike over-designed formatting and inconsistent information between the resume and LinkedIn.

### Cited Findings
- DATA (vendor, UXfolio 2026). 75% stop at a broken link. 61% stop when a portfolio is password-protected and no password is provided. 35% stop reading when a portfolio uses heavy animation or scroll effects. 55% see low visual quality as a red flag. — [UXfolio blog](https://blog.uxfol.io/?p=632413)
- DATA (vendor, UXfolio 2026). Among the 72% who prefer websites, 43% cite not needing to download anything. — [UXfolio blog](https://blog.uxfol.io/?p=632413)
- OPINION (Blind). Candidates send password-protected portfolios without the password, which leads to "a lot of back and forth to get access". — [Blind](https://www.teamblind.com/post/is-pw-protection-driving-recruiters-away-mep7yi3h)
- OPINION (anecdote). One job listing reportedly refused to consider applicants with password-protected projects. The author calls this extreme. — [UX Collective](https://uxdesign.cc/how-to-add-an-nda-project-to-your-portfolio-d2932684be01)
- OPINION (2020 article quoting a recruiter). A password is acceptable when the portfolio contains NDA client work. — [PressReader / Connecticut Post](https://www.pressreader.com/usa/connecticut-post-sunday/20200209/282630329649188)
- DATA (Jobseeker 2025). Red flags include over-designed or inconsistent formatting, dense buzzword paragraphs, generic copied summaries and filler. 98.8% value clean, consistent formatting. — [Jobseeker](https://www.jobseeker.com/en/resume/articles/hr-trends-hiring-statistics)
- OPINION (2021 Profy.dev). Broken links, outdated information and poor design make developers look less competent, and personal sites need ongoing maintenance. — [DEV Community](https://dev.to/profydev/this-survey-among-60-hiring-managers-reveals-don-t-waste-your-time-on-a-react-portfolio-website-17ge)
- OPINION (2025). A UAE recruiter says recruiters check LinkedIn partly to compare it against the CV, and a tailored CV next to an unchanged LinkedIn creates a revealing gap. — [Khaleej Times](https://www.khaleejtimes.com/jobs/uae-recruiters-explain-social-media-shapes-hiring)
- OPINION. FlexJobs says the LinkedIn profile should reflect the resume's claims. Fast Company lists outdated information as a red flag. — [FlexJobs](https://www.flexjobs.com/blog/post/5-ways-employers-compare-resume-and-linkedin-profile); [Fast Company](https://www.fastcompany.com/90892554/5-red-flags-that-make-recruiters-scroll-past-your-linkedin-profile)
- UNVERIFIED. A claim that recruiters cross-check LinkedIn against the CV "in 78% of first-pass screens" comes from a vendor-linked post with no source. Do not use it. — [DEV Community](https://dev.to/cvpilot/linkedin-vs-cv-mismatch-why-recruiters-reject-you-1mle)

### Inferences
- Product requirements that follow directly from this evidence:
  - no login or password wall for the reader by default
  - if gating is needed (NDA work), a per-recipient tokenized link instead of a shared password
  - link-health monitoring, so the page never shows a dead link
  - fast and light pages with minimal animation
  - one source of truth that generates both the web profile and the PDF resume, so the two can't drift apart
- "Outdated" is a recurring complaint, so a visible "last updated" date and easy-update prompts may build reader trust.

### Gaps
- I found no data on slow page load as a recruiter abandonment reason specifically.
- I found no quantified evidence on "can't forward to the hiring manager easily". UXfolio did not report forwarding rates.

## Q4. How do recruiters move candidate info into an ATS? Do they need a PDF? Do structured formats matter?

### Takeaway
ATS workflows are built around an uploaded resume file that gets parsed. A web link alone cannot be parsed. Lever's own documented way to capture a LinkedIn profile is to save it as a PDF and drag it in. 76.8% of HR professionals prefer resumes as PDFs. A downloadable, ATS-parseable PDF is therefore table stakes alongside any profile link.

### Cited Findings
- DOCUMENTATION (Lever). Recruiters can add candidates manually, with the source tagged "Added manually". If parsing fails, they type the details into the fields. — [Lever help: Adding candidates](https://help.lever.co/hc/en-us/articles/20087306571933); [Lever: Understanding resume parsing](https://help.lever.co/hc/en-us/articles/20087345054749)
- DOCUMENTATION (Lever). To capture a LinkedIn profile, save it with LinkedIn's "Save to PDF" and drag it into Lever or use "+ Add resume". The parsed file fills the candidate fields. The Chrome extension flow also uses the exported PDF. — [Lever: Saving a LinkedIn profile as a PDF](https://help.lever.co/hc/en-us/articles/20087299944733); [Lever Chrome extension](https://help.lever.co/hc/en-us/articles/20087299543965)
- DOCUMENTATION (Greenhouse). Recruiters upload a resume to try to auto-fill a new candidate profile. If parsing fails, they enter the details manually. — [Greenhouse support](https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse)
- DOCUMENTATION. Sourcing tools such as Gem and Recruiterflow add candidates from sourcing sites like LinkedIn via browser extensions. — [Gem help](https://help.gem.com/external/adding-a-candidate-to-gem-from-sourcing-sites); [Recruiterflow](https://help.recruiterflow.com/en/articles/2679397-sourcing-candidates-from-linkedin-using-the-recruiterflow-chrome-extension)
- DATA (Jobseeker 2025). 76.8% want resumes submitted as PDF and 12% prefer Word. 82.1% say 1 to 2 pages is ideal. — [Jobseeker](https://www.jobseeker.com/en/resume/articles/hr-trends-hiring-statistics)
- DATA (SHRM blog, 2026). ATS tools are built for traditional resumes and "are not designed to detect deepfakes or AI-generated resumes". — [SHRM](https://www.shrm.org/in/topics-tools/news/blogs/fraudulent-candidates-ai-generated-applications-breaking-recruitment)

### Inferences
- The shareable link should include a one-click "Download PDF resume" that is text-based, single-column and parseable, not a screenshot of the page. That gives the recruiter a file to drop into Greenhouse or Lever and forward to the hiring manager.
- Optional structured exports (JSON Resume, vCard for the business card, schema.org Person markup) could help sourcing extensions and contact capture. I found no evidence that ATSs ingest these today, so they are a nice-to-have.
- Recruiters live inside ATS and sourcing extensions, so the profile URL becomes a field on the candidate record. A stable, permanent URL matters because it sits in the record for months.

### Gaps
- I didn't verify Workday or Ashby workflows. I found no data on how often recruiters manually paste a portfolio URL into the ATS, or how hiring managers receive candidate packets (ATS link vs forwarded PDF vs email).

## Q5. Design and engineering hiring managers: what makes a portfolio or case study good vs bad?

### Takeaway
Hiring managers want to see process and judgment, not just polished output. They want the problem, the candidate's role, constraints, decisions, rejected alternatives, iterations and the measurable value delivered. Three or four relevant case studies is the preferred amount. For engineers, inspectable work (side projects, code) beats a decorative site.

### Cited Findings
- DATA (NN/g survey of 204 UX hiring professionals; article dated 2019-08-04, OLDER). Respondents want the problem, the candidate's role, constraints, timeline, iterations, how research shaped the design, and how the candidate "produced real value for a user and the organization". They also want to know what was left out of a design and why. — [NN/g](https://nngroup.com/articles/ux-design-portfolios/)
- OPINION (NN/g). Expectations differ for designers vs researchers and for junior vs senior candidates. Researcher portfolios should show hands-on experience and the value extracted from research. — [NN/g video](https://www.nngroup.com/videos/ux-portfolios-hiring/); [NN/g researcher portfolio](https://nngroup.com/articles/ux-researcher-portfolio)
- DATA (vendor, UXfolio 2026). 64% say clear explanations of thinking, key decisions and iterations make a case study strong. 71% prefer 3 to 4 case studies. 40% say visual ambition matters. — [UXfolio blog](https://blog.uxfol.io/?p=632413)
- DATA (CodePath 2025). For engineering leaders, side projects/portfolios (38%) and GitHub-style public code (34%) rank above degree (23%) and credentials (4%). Early-career expectations, in ranked order: AI tool fluency, faster time to production-ready code, and learning new tools quickly. — [Fortune](https://www.fortune.com/2025/12/18/tech-hiring-slow-but-not-fully-stalled-exclusive-codepath-data-new-secret-to-land-tech-role)
- OPINION (2021 Profy.dev respondents). GitHub projects with detailed READMEs let interviewers probe decisions. A personal site can signal creativity and dedication but isn't decisive. — [DEV Community](https://dev.to/profydev/this-survey-among-60-hiring-managers-reveals-don-t-waste-your-time-on-a-react-portfolio-website-17ge)
- OPINION (hiring manager). "We didn't care about the portfolio: knowing a programming language … was more important" (generalist web engineers). — [HackerNoon](https://sia.hackernoon.com/faqs-for-a-software-engineering-hiring-manager-part-3-of-5-portfolios-and-githubs)

### Inferences
- A case-study template in the product should prompt for problem, role, constraints, decisions and alternatives, outcome metrics, and what the candidate would do differently. That structure is what hiring managers say they want, and it also counters the "generic AI" signals in Q7.
- The product should cap and order featured projects (3 to 4, most relevant first) rather than encouraging an endless gallery.

### Gaps
- I found no 2024-2026 independent (non-vendor) survey of engineering hiring managers on personal sites specifically.

## Q6. Freelance clients: what convinces them to hire?

### Takeaway
I found no rigorous survey that isolates testimonials, case studies, pricing clarity or response time. Available data points to quality and consistency, communication, relevant specialised experience, reviews and referrals as the main drivers. Clutch reports cost transparency as a top B2B buyer concern for provider websites.

### Cited Findings
- DATA (Upwork SMB survey, 2026, n=750; vendor). The main reason for engaging freelancers is access to specialized skills (25%). In the broader population, quality and consistency (45%) and communication and collaboration (43%) top the list. — [Upwork](https://www.upwork.com/resources/how-smbs-are-using-freelancers)
- DATA (Fiverr, July 15-31 2024, 3.5k responses from active Fiverr users; vendor and biased sample). 60% of small businesses regularly use freelance talent. — [Fiverr](https://www.fiverr.com/cp/small-business-month-2025)
- DATA (Clutch, 2020, n=451; OLDER, vendor). 94% of B2B buyers have used an online review in a buying decision, and 47% read at least six reviews. — [Clutch criteria](https://clutch.co/resources/criteria-for-hiring-service-providers)
- DATA (Clutch press release; date not verified). B2B buyers are most concerned about transparent costs on B2B company websites. — [Clutch press release](https://clutch.co/press-releases/b2b-buyers-most-concerned-about-transparent-costs-b2b-companies-websites)
- DATA (Clutch/Ignite Visibility 2018; OLDER). Marketing decision-makers rely heavily on referrals to choose SEO providers. — [Clutch](https://clutch.co/press-releases/marketing-decision-makers-value-expertise-service-offerings-new-survey-finds)
- OPINION (Upwork client guidance). Key factors are communication, preparedness, enthusiasm, and availability and timeline fit. "A highly qualified freelancer who can't start for three weeks may not be the right choice." The portfolio is "the fastest way" to prove quality before an interview. Upwork recommends a small paid test project and a scorecard. — [Upwork vetting guide](https://www.upwork.com/resources/how-to-find-freelancers-and-vet-them)
- PLATFORM MECHANIC. Upwork's Job Success Score reflects client satisfaction, rehires and long-term relationships. — [Upwork](https://www.upwork.com/resources/hire-top-rated-freelancers)
- OPINION. Marketing freelancers should provide case studies. Trust matters because hiring carries financial and reputational risk. — [Business.com](https://www.business.com/articles/hiring-freelancers-skills/)

### Inferences
- A freelancer profile mode needs different above-the-fold fields than a job-seeker mode:
  - services offered
  - relevant case studies with results
  - verifiable testimonials or reviews, ideally linking to the source (Upwork, Clutch, LinkedIn recommendations)
  - availability or start date
  - a pricing signal (rate range or "projects from X")
  - a fast contact or booking CTA
- Reviews carry weight because they are third-party. Self-hosted testimonials should be made verifiable (named, linked) to earn similar trust.

### Gaps
- I found no data on response time as a hiring factor, and no data on pricing display ("rates visible vs on request") and conversion for individual freelancers.

## Q7. Trust issues: fake experience, AI-generated resumes and portfolios, verification (2024-2026)

### Takeaway
Volume and fraud have both risen sharply. Greenhouse applications per job went from 28 (2021) to 95 (2025). 39% of candidates use AI in applications (Gartner). 28% of US applicants admit using AI to generate fake work samples or portfolios (Greenhouse). Gartner predicts 1 in 4 candidate profiles could be fake by 2028. Reviewers say they notice AI-written portfolios, from generic buzzwords and a missing personal voice. Recruiters are shifting toward verification: background checks, cross-referencing, earlier video calls and in-person interviews.

### Cited Findings
- DATA (Greenhouse platform data, pulled Aug 2025). Average applications per job rose from 28 in 2021 to 95 in 2025 (+239%). Recruiters manage about one-third fewer roles than in 2021. — [Greenhouse blog](https://www.greenhouse.com/uk/blog/hiring-pipeline-overload)
- DATA (Greenhouse 2025 Workforce Report, US). More than 1 in 5 candidates used AI agents to apply automatically. 28% said they had used AI to generate fake work samples or portfolios. — [Greenhouse blog](https://www.greenhouse.com/uk/blog/hiring-pipeline-overload)
- DATA (Greenhouse survey, reported via search). 89% of UK and Irish employers believe they've rejected real candidates because their applications seemed fake or AI-generated. I saw this in search results and did not verify it on the primary page. — [Greenhouse blog](https://www.greenhouse.com/uk/blog/hiring-pipeline-overload)
- DATA (Gartner survey of 3,290 candidates, July 2025). 39% used AI during the application process. Of those, half used it for cover letters, 36% for writing samples, and 29% for assessment answers. — [SHRM](https://www.shrm.org/in/topics-tools/news/blogs/fraudulent-candidates-ai-generated-applications-breaking-recruitment)
- DATA (unnamed survey of 3,000 candidates, cited by SHRM 2026). 6% admitted to interview fraud, either posing as someone else or having someone pose as them. — [SHRM](https://www.shrm.org/in/topics-tools/news/blogs/fraudulent-candidates-ai-generated-applications-breaking-recruitment)
- FORECAST (Gartner). By 2028, 1 in 4 candidate profiles worldwide could be fake. This is a prediction, not a measurement. — [SHRM](https://www.shrm.org/in/topics-tools/news/blogs/fraudulent-candidates-ai-generated-applications-breaking-recruitment); [Greenhouse](https://www.greenhouse.com/uk/blog/hiring-pipeline-overload)
- DATA (Canva survey, 2025). 45% of applicants use AI to complete job applications. LinkedIn sees about 11,000 applications a minute. — [eWeek](https://www.eweek.com/news/ai-job-applications-linkedin/)
- REPORTING (June 2025). Recruiters are being "swamped" with AI-generated applications. — [Semafor](https://www.semafor.com/article/06/24/2025/recruiters-swamped-with-ai-generated-job-applications)
- REPORTING. Fake identities with fake faces and voices are being used to get jobs. One recruiter reported that all 12 of her interviews in one week were with fake candidates. — [The Week](https://theweek.com/tech/fake-ai-job-seekers)
- DATA (vendor, UXfolio 2026). 100% of portfolio reviewers have noticed AI use. The tells they named: buzzwords without detail (68%), polished writing with no personal voice (62%), visuals that don't match the described process (41%), generic process steps without real artifacts (39%), generic section headers (33%). 71% say their organisation does not use AI to screen portfolios. — [UXfolio blog](https://blog.uxfol.io/?p=632413)
- DATA (Jobseeker 2025). 81.6% of recruiters have encountered AI-written cover letters. They detect them through lack of personalization (61.1%) and style and tone (59.8%). 54% are less likely to proceed with unedited AI content. — [Jobseeker](https://www.jobseeker.com/en/resume/articles/hr-trends-hiring-statistics)
- DATA (Monster Credibility Gap Report, Jan 2026, 1,000+ US job seekers, Pollfish). 13% admit to recent lies or misleading content on their resume. — [Monster](https://www.monster.com/career-advice/research/credibility-gap)
- OPINION / guidance (SHRM 2026). Don't assume applicant information is accurate. Run background checks, cross-check with previous employers and schools, note inconsistencies between resume and interview, and prefer in-person interviews where practical. — [SHRM](https://www.shrm.org/in/topics-tools/news/blogs/fraudulent-candidates-ai-generated-applications-breaking-recruitment)
- DATA (LinkedIn, 2026). LinkedIn published a "Job Search Safety Pulse" on trust and safety in the job search. I did not read its details. — [LinkedIn News](https://news.linkedin.com/2026/LinkedIn-Job-Search-Safety-Pulse)

### Inferences
- In 2026 a pretty AI-generated profile is a liability, not an asset. Readers actively look for generic AI tells. A product that auto-generates profiles with AI risks making every user look like spam unless it forces specific, personal, artifact-backed content (real screenshots, repo links, metrics, named collaborators).
- Verification is a differentiator for the reader. Options include:
  - verified email or domain for current employer
  - linked and verified LinkedIn or GitHub accounts
  - verifiable testimonials or references
  - link-out evidence for claims
  - a consistent single source of truth across PDF and web
  - a visible "last updated" date

  Each one directly addresses the cross-checking that SHRM and recruiters describe.
- The volume surge (about 95 applications per job) means attention is scarcer. The profile should get a reader to "yes/no, forward to the hiring manager" in under 30 seconds.

### Gaps
- I couldn't read the primary Gartner press release (July 31, 2025) or the full Greenhouse 2025 Workforce Report methodology. The figures are taken from SHRM's and Greenhouse's own summaries.
- I found no data on whether verification badges on candidate profiles change recruiter behaviour.
- I found no recent r/recruiting or r/humanresources thread-level evidence. Reddit was not reachable in this pass, so community sentiment is represented only via Blind and news anecdotes.
