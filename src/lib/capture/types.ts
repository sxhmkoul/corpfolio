/** What a capture of a live page returns: its metadata and, when asked, a screenshot. */
export type PageCapture = {
  title: string;
  description: string;
  /** The site's own name for itself, e.g. "Medium". */
  publisher: string;
  /** A PNG, JPEG or WebP screenshot of the top of the page, or null when none was taken. */
  screenshot: Uint8Array | null;
};

/** What a capture of a public GitHub repository returns. */
export type RepoCapture = { name: string; description: string; languages: string[] };

export type CaptureFailure = {
  ok: false;
  /** missing: the page or repository doesn't exist or isn't public. failed: anything else. */
  reason: "missing" | "failed";
};
export type Captured<T> = { ok: true; value: T } | CaptureFailure;

/** The outside services behind captures. Swapped for a fake in tests and in fake mode. */
export type Capturer = {
  page(url: URL, opts: { screenshot: boolean }): Promise<Captured<PageCapture>>;
  repo(owner: string, name: string): Promise<Captured<RepoCapture>>;
};
