import { afterEach, describe, expect, it, vi } from "vitest";
import { claudeExtract } from "./claude";

vi.mock("server-only", () => ({}));

/** A Messages API reply, as the API would send it. */
function reply(stop_reason: string, text: string) {
  return new Response(
    JSON.stringify({
      id: "msg_test",
      type: "message",
      role: "assistant",
      model: "claude-opus-5-5",
      content: text ? [{ type: "text", text }] : [],
      stop_reason,
      stop_sequence: null,
      usage: { input_tokens: 10, output_tokens: 10 },
    }),
    { status: 200, headers: { "content-type": "application/json" } },
  );
}

const sent: { url: string; body: Record<string, unknown>; headers: Headers }[] = [];
function stubApi(res: Response) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      sent.push({ url: String(url), body: JSON.parse(String(init.body)), headers: new Headers(init.headers) });
      return res;
    }),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  sent.length = 0;
});

const pdf = new TextEncoder().encode("%PDF-1.7\n");
const extraction = {
  name: "Meera Iyer",
  headline: "",
  summary: "",
  location: "",
  email: "",
  phone: "",
  links: [],
  experience: [],
  education: [],
  skills: ["Go"],
  certifications: [],
  projects: [],
};

describe("claudeExtract", () => {
  it("sends the PDF as a base64 document with the planned model, effort and fallbacks", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
    stubApi(reply("end_turn", JSON.stringify(extraction)));
    const r = await claudeExtract(pdf);
    expect(r).toEqual({ ok: true, extraction });
    const { body, headers } = sent[0]!;
    expect(body).toMatchObject({ model: "claude-opus-5-5", fallbacks: "default", output_config: { effort: "low" } });
    expect(headers.get("anthropic-beta")).toContain("server-side-fallback-2026-07-01");
    const doc = (body.messages as { content: { type: string; source?: { data: string } }[] }[])[0]!.content[0]!;
    expect(doc.type).toBe("document");
    expect(doc.source!.data).toBe(Buffer.from(pdf).toString("base64"));
  });

  it("reports a refusal as unreadable", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
    stubApi(reply("refusal", ""));
    expect(await claudeExtract(pdf)).toEqual({ ok: false, reason: "unreadable" });
  });

  it("reports a reply cut off at the token limit as unreadable", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
    stubApi(reply("max_tokens", '{"name": "Mee'));
    expect(await claudeExtract(pdf)).toEqual({ ok: false, reason: "unreadable" });
  });
});

describe("claudeExtract failures", () => {
  it("reports a server error as a failure on our side, not an unreadable file", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
    stubApi(
      new Response(JSON.stringify({ type: "error", error: { type: "api_error", message: "x" } }), { status: 500 }),
    );
    expect(await claudeExtract(pdf)).toEqual({ ok: false, reason: "failed" });
  });
});
