/**
 * Link-preview crawlers and search bots. When someone pastes a private link
 * into WhatsApp or Slack, the app fetches it to build a preview; that must
 * not count as the recipient opening it.
 *
 * Match the crawlers by name, not the apps: LinkedIn, Facebook and Instagram
 * open links in an in-app browser whose user agent names the app
 * ("[LinkedInApp]", "FBAN/FBIOS"). Those are real people, often recruiters.
 */
const BOT_PATTERN = new RegExp(
  [
    "bot\\b",
    "bot/",
    "crawler",
    "spider",
    "facebookexternalhit",
    "facebookcatalog",
    "^whatsapp/",
    "slack-imgproxy",
    "skypeuripreview",
    "embedly",
    "quora link preview",
    "outbrain",
    "vkshare",
    "w3c_validator",
    "google-inspectiontool",
    "google-pagerenderer",
    "headlesschrome",
    "^curl/",
    "^wget/",
    "python-requests",
    "python-urllib",
    "node-fetch",
    "undici",
    "go-http-client",
    "okhttp",
  ].join("|"),
  "i",
);

export function isBot(userAgent: string | null | undefined) {
  if (!userAgent?.trim()) return true;
  return BOT_PATTERN.test(userAgent);
}
