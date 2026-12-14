import "server-only";
import { fakeCapturer } from "./fake";
import { githubRepoDetails } from "./github";
import { microlinkPage } from "./microlink";
import type { Capturer } from "./types";

const realCapturer: Capturer = { page: microlinkPage, repo: githubRepoDetails };

/** The capturer in use: fixed results in fake mode, Microlink and GitHub otherwise. */
export function capturer(): Capturer {
  return process.env.CORPFOLIO_FAKE_SERVICES === "1" ? fakeCapturer : realCapturer;
}

export { capturableUrl, githubRepo } from "./address";
export type { Capturer } from "./types";
