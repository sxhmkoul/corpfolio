/**
 * Addresses Corpfolio will ask an outside service to capture: http or https only, with a public host
 * name. Rejected before any outside call, so a capture can never be pointed at a private network.
 */
export function capturableUrl(raw: string): URL | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  // IP literals (v4 and v6) and single-label or reserved names are never public sites.
  if (/^[\d.]+$/.test(host) || host.startsWith("[")) return null;
  if (!host.includes(".")) return null;
  if (/(^|\.)(localhost|local|internal|intranet|lan|home|corp|test|invalid|example)$/.test(host)) return null;
  return url;
}

const GITHUB_NAME = /^[A-Za-z0-9_.-]{1,100}$/;

/** `github.com/<owner>/<repo>` (with or without .git, a trailing slash or a deeper path) or null. */
export function githubRepo(url: URL): { owner: string; name: string } | null {
  if (!/^(www\.)?github\.com$/i.test(url.hostname)) return null;
  const [owner, rawName] = url.pathname.split("/").filter(Boolean);
  const name = rawName?.replace(/\.git$/, "");
  if (!owner || !name || !GITHUB_NAME.test(owner) || !GITHUB_NAME.test(name)) return null;
  if (name === "." || name === "..") return null;
  return { owner, name };
}
