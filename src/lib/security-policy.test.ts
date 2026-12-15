import { describe, expect, it } from "vitest";
import { contentSecurityPolicy } from "./security-policy";

const directive = (policy: string, name: string) =>
  policy
    .split(";")
    .map((d) => d.trim())
    .find((d) => d.startsWith(`${name} `));

describe("contentSecurityPolicy", () => {
  it("keeps every directive the site already sent", () => {
    const p = contentSecurityPolicy({ supabaseUrl: "", supabaseKey: "" });
    for (const d of ["frame-ancestors 'self'", "base-uri 'self'", "form-action 'self'", "object-src 'none'"])
      expect(p).toContain(d);
  });

  it("allows images, fonts and styles from this site only in local mode", () => {
    const p = contentSecurityPolicy({ supabaseUrl: "", supabaseKey: "" });
    expect(directive(p, "img-src")).toBe("img-src 'self' data: blob:");
    expect(directive(p, "font-src")).toBe("font-src 'self'");
    expect(directive(p, "style-src")).toBe("style-src 'self' 'unsafe-inline'");
  });

  it("adds only the Supabase public media path when Supabase is set up", () => {
    const p = contentSecurityPolicy({ supabaseUrl: "https://abc.supabase.co/", supabaseKey: "pk" });
    expect(directive(p, "img-src")).toBe(
      "img-src 'self' data: blob: https://abc.supabase.co/storage/v1/object/public/media/",
    );
  });

  it("sets no script or default policy, so cached pages keep working", () => {
    const p = contentSecurityPolicy({ supabaseUrl: "", supabaseKey: "" });
    expect(directive(p, "script-src")).toBeUndefined();
    expect(directive(p, "default-src")).toBeUndefined();
  });
});
