import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SetupSteps } from "./steps";

const labels = (html: string) => [...html.matchAll(/<li[^>]*>(.*?)<\/li>/g)].map((m) => m[1]);
const current = (html: string) => /<li aria-current="step"[^>]*>(.*?)<\/li>/.exec(html)?.[1];

describe("SetupSteps", () => {
  it("counts the résumé step while a service can read it", () => {
    const html = renderToStaticMarkup(<SetupSteps current="work" canImport />);
    expect(labels(html)).toEqual(["1. Your link", "2. Résumé", "3. Your work", "4. Review and publish"]);
    expect(current(html)).toBe("3. Your work");
  });

  it("leaves the résumé step out, and numbers the rest without it, while import is off", () => {
    const html = renderToStaticMarkup(<SetupSteps current="work" canImport={false} />);
    expect(labels(html)).toEqual(["1. Your link", "2. Your work", "3. Review and publish"]);
    expect(current(html)).toBe("2. Your work");
  });
});
