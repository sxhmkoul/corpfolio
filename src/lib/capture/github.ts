import "server-only";
import { CAPTURE_TIMEOUT_MS } from "./microlink";
import type { Captured, RepoCapture } from "./types";

const API = "https://api.github.com";

function headers(): Record<string, string> {
  const h: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "corpfolio",
  };
  if (process.env.GITHUB_TOKEN) h.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return h;
}

/** The top languages of a repository by bytes of code, largest first. */
export function topLanguages(bytes: Record<string, unknown>, n = 3): string[] {
  return Object.entries(bytes)
    .filter((e): e is [string, number] => typeof e[1] === "number" && e[1] > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([name]) => name);
}

/** A public repository's description and top three languages, from GitHub's REST API. */
export async function githubRepoDetails(owner: string, name: string): Promise<Captured<RepoCapture>> {
  const signal = AbortSignal.timeout(CAPTURE_TIMEOUT_MS);
  const path = `${API}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
  try {
    const repo = await fetch(path, { headers: headers(), signal });
    // GitHub answers 404 for private repositories as well as missing ones.
    if (repo.status === 404) return { ok: false, reason: "missing" };
    if (!repo.ok) return { ok: false, reason: "failed" };
    const info = (await repo.json()) as { name?: unknown; description?: unknown; private?: unknown };
    if (info.private === true) return { ok: false, reason: "missing" };
    const langs = await fetch(`${path}/languages`, { headers: headers(), signal });
    const languages = langs.ok ? topLanguages((await langs.json()) as Record<string, unknown>) : [];
    return {
      ok: true,
      value: {
        name: typeof info.name === "string" ? info.name.slice(0, 100) : name,
        description: typeof info.description === "string" ? info.description.trim().slice(0, 300) : "",
        languages,
      },
    };
  } catch {
    return { ok: false, reason: "failed" };
  }
}
