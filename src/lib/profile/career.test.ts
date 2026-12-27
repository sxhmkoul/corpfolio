import { describe, expect, it } from "vitest";
import {
  careerOf,
  figureOf,
  heightsOf,
  jobAt,
  lengthOf,
  monthLabel,
  monthOf,
  readMonth,
  stepsOf,
  ticksFor,
} from "./career";
import { profileDataSchema } from "./schema";

const NOW = monthOf(new Date("2026-12-10T00:00:00Z"));
const month = (year: number, m: number) => year * 12 + m - 1;
const career = (...dates: [start: string, end: string][]) =>
  careerOf(
    profileDataSchema.parse({
      experience: dates.map(([start, end], i) => ({ id: `j${i}`, role: `Job ${i}`, company: "Acme", start, end })),
    }).experience,
    NOW,
  );

describe("reading a date", () => {
  it.each([
    ["Mar 2021", month(2021, 3)],
    ["March 2021", month(2021, 3)],
    ["sept. 2021", month(2021, 9)],
    ["15 Jan 2021", month(2021, 1)],
    ["03/2021", month(2021, 3)],
    ["2021-03", month(2021, 3)],
    ["15/01/2021", month(2021, 1)],
  ])("%s names a month", (text, m) => expect(readMonth(text)).toEqual({ month: m, exact: true }));

  it.each(["2021", "Summer 2021", "c. 2021"])("%s only names a year", (text) =>
    expect(readMonth(text)).toEqual({ month: month(2021, 1), exact: false }),
  );

  it.each(["", "soon", "21", "12345", "present"])("%j names neither", (text) => expect(readMonth(text)).toBeNull());
});

describe("careerOf", () => {
  it("puts jobs in order, whatever order the owner keeps them in", () => {
    expect(career(["2022", ""], ["2017", "2019"], ["2019", "2022"]).map((j) => j.id)).toEqual(["j1", "j2", "j0"]);
  });

  it("joins one job to the next, by year or by month", () => {
    const years = career(["2017", "2019"], ["2019", "2022"]);
    expect(years[0]!.to).toBe(years[1]!.from);
    const months = career(["Jul 2017", "May 2019"], ["Jun 2019", "present"]);
    expect(months[0]!.to).toBe(months[1]!.from);
    expect(months[1]!.to).toBeNull();
  });

  it("leaves out a job whose dates can't be read, haven't come or run backwards", () => {
    expect(career(["", "2020"], ["2019", "soon"], ["2031", ""], ["2022", "2020"])).toEqual([]);
  });

  it("gives a job that began and ended in one year that year", () => {
    const [job] = career(["2020", "2020"]);
    expect(job!.to! - job!.from).toBe(12);
  });
});

describe("lengthOf", () => {
  const length = (start: string, end: string) => lengthOf(career([start, end])[0]!, NOW);
  it("is as exact as the dates, and no more", () => {
    expect(length("Jun 2019", "Mar 2022")).toBe("2 yr 10 mo");
    expect(length("Jan 2020", "Dec 2021")).toBe("2 yr");
    expect(length("May 2021", "May 2021")).toBe("1 mo");
    expect(length("2019", "2022")).toBe("3 yr");
    expect(length("2020", "2020")).toBe("1 yr");
    expect(length("Jun 2019", "2022")).toBe("");
    expect(length("2022", "")).toBe("Since 2022");
    expect(length("Apr 2022", "")).toBe("4 yr 9 mo");
  });
});

describe("along the line", () => {
  it("rises with the time worked, counting time in two jobs once", () => {
    expect(heightsOf(career(["2016", "2018"], ["2018", "2020"]), NOW)).toEqual([0.5, 1]);
    expect(heightsOf(career(["2016", "2020"], ["2018", "2020"]), NOW)).toEqual([1, 1]);
  });

  it("names the job begun last at a moment, and none in a gap", () => {
    const jobs = career(["2016", "2018"], ["2017", "2018"], ["2020", ""]);
    expect(jobAt(jobs, month(2016, 6))).toBe(0);
    expect(jobAt(jobs, month(2017, 6))).toBe(1);
    expect(jobAt(jobs, month(2019, 1))).toBe(-1);
    expect(jobAt(jobs, NOW - 0.01)).toBe(2);
  });

  it("draws the career as steps with no holes, up to now", () => {
    const steps = stepsOf(career(["2016", "2018"], ["2020", "2022"]), NOW);
    expect(steps.map((s) => s.job)).toEqual([0, -1, 1, -1]);
    expect(steps.at(-1)!.to).toBe(NOW);
    steps.slice(1).forEach((s, i) => expect(s.from).toBe(steps[i]!.to));
    expect(steps[2]!.level).toBe(1);
    expect(steps[0]!.level).toBeLessThan(1);
    expect(steps[1]!.level).toBeLessThan(steps[0]!.level);
  });

  it("marks years for a long career and months for a new one, never too many", () => {
    const labels = (from: number, to: number, most: number) => ticksFor(from, to, most).map((t) => t.label);
    expect(labels(month(2017, 7), NOW, 10)).toEqual("2018 2019 2020 2021 2022 2023 2024 2025 2026".split(" "));
    expect(labels(month(1990, 1), NOW, 8).length).toBeLessThanOrEqual(9);
    expect(labels(month(2026, 2), NOW, 5)).toEqual(["Apr 2026", "Jul 2026", "Oct 2026"]);
    expect(monthLabel(NOW - 1)).toBe("Dec 2026");
  });
});

describe("figureOf", () => {
  it("finds the share a result talks about, and the words it stands in", () => {
    expect(figureOf("Failed payments down 38%; tickets down 70%.")).toEqual({
      text: "38%",
      caption: "Failed payments down 38%",
      share: { before: 0, after: 38 },
    });
    expect(figureOf("Launched in May. Activation rose from 41% to 63.4% in a year.")).toEqual({
      text: "63.4%",
      caption: "Activation rose from 41% to 63.4% in a year",
      share: { before: 41, after: 63 },
    });
    expect(figureOf("Sales grew 140%.")).toMatchObject({ text: "140%", share: null });
  });

  it.each([
    ["Raised ₹2.5 Cr in a week", "₹2.5 Cr"],
    ["Saved $1,200,000 a year", "$1,200,000"],
    ["Pages load 3x faster", "3x"],
    ["Used by 2.1M people", "2.1M"],
  ])("%s", (text, figure) => expect(figureOf(text)).toMatchObject({ text: figure, share: null }));

  it.each(["No downtime", "Shipped in 3 months", "Won in 2021", "Ran 40 sessions", ""])(
    "leaves %j alone, which has no result to set large",
    (text) => expect(figureOf(text)).toBeNull(),
  );
});
