import { expect, test, type Locator, type Page, type Route } from "@playwright/test";

/*
 * The whole owner journey, in order, against one local-mode account:
 * sign up, import a résumé, add work, publish, share a private link, see it
 * opened, turn it off and back on. Runs on desktop only (see
 * playwright.config.ts): local mode has one built-in account.
 */
/** The og:image address in a page's HTML. */
function previewImage(html: string) {
  const m = /<meta property="og:image" content="([^"]+)"/.exec(html);
  expect(m, "page has an og:image").not.toBeNull();
  return m![1]!.replace(/&amp;/g, "&");
}

/** Sets a colour picker the way a pointer would: its value changes, then input and change fire. */
function pickColour(panel: Locator, label: string, value: string) {
  return panel.getByLabel(`${label} colour`).evaluate((el, v) => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    set.call(el, v);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }, value);
}

/** Every colour the business card shows, so a page can be compared with and without owner CSS. */
function cardColours(page: Page) {
  return page
    .locator('[data-part="card"]')
    .first()
    .evaluate((el) =>
      [el, ...el.querySelectorAll("*")]
        .map((n) => {
          const c = getComputedStyle(n);
          return `${c.color}|${c.backgroundColor}`;
        })
        .join(";"),
    );
}

/** The design controls, at the top of the editor: the look, then the page's parts. */
const designPanel = (page: Page) => page.locator("section", { has: page.locator("#set-design") });

/** Opens the rows of the design controls that start closed. */
async function openDesign(page: Page) {
  await page.locator("#group-site > summary").click();
  await page.locator("#group-look summary", { hasText: "Theme, corners and spacing" }).click();
}

/** Opens one part of the page layout, which shows its layout, its design and where it sits. */
async function selectPart(panel: Locator, label: string) {
  const row = panel.locator("button[aria-expanded]").filter({ hasText: new RegExp(`^${label}`) });
  if ((await row.getAttribute("aria-expanded")) === "false") await row.click();
  await expect(row).toHaveAttribute("aria-expanded", "true");
}

test.describe.configure({ mode: "serial" });

const username = "ananya-e2e";

test("a new owner sets up, publishes and shares their page", async ({ page, browser, request }) => {
  test.slow(); // the whole journey in one go
  // The name typed on the landing page is still there after signing in, with a link made from it.
  await page.goto("/");
  await page.getByLabel("Your name").fill("Ananya Rao");
  await page.goto("/login");
  await expect(page.getByText(/We'll suggest .*\/ananya-rao/)).toBeVisible();
  await page.goto("/app");
  await expect(page.getByRole("heading", { name: "Choose your link" })).toBeVisible();
  await expect(page.getByLabel("Your name")).toHaveValue("Ananya Rao");
  await expect(page.getByLabel("Link", { exact: true })).toHaveValue("ananya-rao");
  await page.getByLabel(/What you do/).fill("Product designer for fintech");
  await page.getByLabel("Link", { exact: true }).fill(username);
  await expect(page.getByText(`/${username} is yours if you want it.`)).toBeVisible();
  await page.getByRole("button", { name: "Create my profile" }).click();

  // Résumé: the AI notice is shown before the file can be chosen; fake mode reads any PDF as a two-job résumé.
  await expect(page).toHaveURL(/\/app\/setup$/);
  await expect(page.getByRole("heading", { name: "Start from your résumé" })).toBeVisible();
  await expect(page.getByText(/read by Claude, an AI service/)).toBeVisible();
  await page.getByLabel("Résumé or LinkedIn PDF").setInputFiles({
    name: "resume.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.7\n% test résumé\n"),
  });
  await page.getByRole("button", { name: "Import PDF" }).click();
  await expect(page.getByRole("heading", { name: "Show your work" })).toBeVisible();

  // Leaving after the résumé step resumes at the work step.
  await page.goto("/app");
  await expect(page).toHaveURL(/\/app\/setup$/);
  await expect(page.getByRole("heading", { name: "Show your work" })).toBeVisible();

  // Work: a live site and a repository; fake mode captures both without the network.
  await page.getByLabel("Site address").fill("https://ananya-portfolio.co");
  await page.getByLabel("Title").fill("Checkout redesign");
  await page.getByRole("button", { name: "Add another piece of work" }).click();
  const second = page.getByRole("group", { name: "Work 2" });
  await second.getByRole("radio", { name: /GitHub repository/ }).check();
  await second.getByLabel("Repository address").fill("https://github.com/ananya-e2e/ledger-voice");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/app\/profile$/, { timeout: 15_000 });

  // The editor opens on a finished site: design first, and sample content in what is still empty.
  const sets = page.locator("h2[id^=set-]");
  await expect(sets.first()).toHaveText("Design");
  await expect(page.locator("#group-look")).toHaveAttribute("open", "");
  const first = page.frameLocator('iframe[title^="Preview of your profile"]');
  await expect(first.locator('[data-section="hero"]')).toHaveAttribute("data-layout", "stage");
  await expect(first.locator('[data-section="highlights"]')).toBeAttached();
  await expect(first.getByText("until you fill in Highlights")).toBeAttached();

  // Nothing is public until Publish is pressed.
  expect((await request.get(`/${username}`)).status()).toBe(404);

  // A name, a headline and a way to be reached are enough to publish. The rest is worth adding, and can wait.
  const checklist = page.locator("section[aria-labelledby=setup-title]");
  await expect(checklist.getByRole("heading", { name: "Get your link out" })).toBeVisible();
  await expect(checklist.getByText("2 of 3 done")).toBeVisible();
  await checklist.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Your page is live")).toBeVisible();
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(new RegExp(`/${username}$`));

  await expect(checklist.getByRole("heading", { name: "Make your page stronger" })).toBeVisible();
  await checklist.getByRole("button", { name: /Add one result with a number/ }).click();
  await page.getByRole("button", { name: "Add a highlight", exact: true }).click();
  await page.getByRole("textbox", { name: "Number", exact: true }).fill("40%");
  await page.getByRole("textbox", { name: "What it measures" }).fill("faster checkout");
  await expect(page.locator("#group-highlights > summary")).toContainText("1 highlight");
  await expect(checklist).toHaveCount(0);
  await expect
    .poll(async () => (await (await request.get(`/${username}`)).text()).includes("faster checkout"), {
      timeout: 10_000,
    })
    .toBe(true);

  // The public page, its preview image and its downloads
  const pub = await request.get(`/${username}`);
  expect(pub.status()).toBe(200);
  const html = await pub.text();
  expect(html).toContain("Ananya Rao");
  // The number comes first, then the two pieces of work, then the imported experience.
  const order = [...html.matchAll(/<section id="([a-z]+)" aria-labelledby/g)].map((m) => m[1]);
  expect(order.slice(0, 3)).toEqual(["highlights", "projects", "experience"]);
  expect(html).toContain("Checkout redesign");
  expect(html).toContain("A repository captured in fake mode.");
  expect(html).toContain("Northwind Pay");
  const ogUrl = previewImage(await pub.text());
  expect(new URL(ogUrl).pathname).toBe(`/${username}/card.png`);
  const og = await request.get(ogUrl);
  expect(og.status()).toBe(200);
  expect(og.headers()["content-type"]).toBe("image/png");
  const vcf = await request.get(`/${username}/contact.vcf`);
  expect(vcf.status()).toBe(200);
  expect(await vcf.text()).toContain("FN:Ananya Rao");
  const pdf = await request.get(`/${username}/resume.pdf`);
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()["content-type"]).toContain("application/pdf");

  // Returning owners land on their links once setup is done.
  await page.goto("/app");
  await expect(page).toHaveURL(/\/app\/links$/);

  // A private link
  await page.getByLabel("Who is it for?").fill("Priya at Acme");
  await page.getByRole("button", { name: "Create link" }).click();
  const created = page.getByLabel("New private link");
  await expect(created).toBeVisible();
  const privateUrl = await created.inputValue();
  expect(privateUrl).toMatch(new RegExp(`/${username}/s/[A-Za-z0-9_-]{12,}$`));
  const row = page.getByRole("listitem").filter({ hasText: "Priya at Acme" });
  await expect(row.getByText("Not opened yet")).toBeVisible();

  // The reader opens it in their own browser, then reloads: one open.
  const reader = await browser.newContext();
  const readerPage = await reader.newPage();
  await readerPage.goto(privateUrl);
  await expect(readerPage.getByText("Ananya Rao").first()).toBeVisible();
  // Its preview is the same card, from its own address.
  const privateOg = previewImage(await readerPage.content());
  expect(new URL(privateOg).pathname).toBe(`${new URL(privateUrl).pathname}/card.png`);
  expect((await request.get(privateOg)).headers()["content-type"]).toBe("image/png");
  await expect(readerPage.getByText(/can see that this link was opened, but not who you are/)).toBeVisible();
  await readerPage.reload();

  await page.reload();
  await expect(row.getByText(/Opened 1 time/)).toBeVisible();

  // Turn it off: confirm, then the reader sees it has stopped working.
  await row.getByRole("button", { name: "Turn off" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Turn off" }).click();
  await expect(page.getByText("Turned off the link for Priya at Acme")).toBeVisible();
  await readerPage.reload();
  await expect(readerPage.getByRole("heading", { name: "This link has been turned off" })).toBeVisible();
  expect((await request.get(privateOg)).status()).toBe(404);

  // And back on.
  await page.getByRole("button", { name: "Turn back on" }).click();
  await expect(page.getByText("The link for Priya at Acme works again")).toBeVisible();
  await readerPage.reload();
  await expect(readerPage.getByText("Ananya Rao").first()).toBeVisible();
  await reader.close();

  // Card style: pick a stock, typeface and layout; it saves on its own and survives a reload.
  await page.goto("/app/card");
  await page.getByRole("button", { name: "Navy" }).click();
  await page.getByRole("button", { name: /Classic/ }).click();
  await page.getByRole("button", { name: /QR on the back/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Navy" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: /Classic/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: /QR on the back/ })).toHaveAttribute("aria-pressed", "true");

  // Saving the profile afterwards keeps the card style.
  await page.goto("/app/profile");
  await page.getByRole("textbox", { name: "Location", exact: true }).first().fill("Pune, India");
  await expect(page.getByRole("status").filter({ hasText: "All changes saved" }).first()).toBeVisible({
    timeout: 10_000,
  });
  await page.goto("/app/card");
  await expect(page.getByRole("button", { name: "Navy" })).toHaveAttribute("aria-pressed", "true");

  // The new card style gave the preview image a new address.
  const restyled = previewImage(await (await request.get(`/${username}`)).text());
  expect(restyled).not.toBe(ogUrl);

  // With the public page off, the address serves no preview.
  await page.goto("/app/settings");
  await page.getByRole("switch", { name: /can see my page/ }).click();
  await expect(page.getByText("Your public page is off")).toBeVisible();
  expect((await request.get(restyled)).status()).toBe(404);
  await page.getByRole("switch", { name: /can see my page/ }).click();
  await expect(page.getByText("Your page is live")).toBeVisible();
});

/** The section ids of a public site, in order. */
const sectionOrder = (html: string) => [...html.matchAll(/<section id="([a-z]+)" aria-labelledby/g)].map((m) => m[1]);
/** Stored-image addresses on a public site. */
const mediaIn = (html: string) =>
  new Set([...html.matchAll(/\/media\/[\w-]+\/[\w-]+\.(?:png|jpg|webp)/g)].map((m) => m[0]));
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAABAAAAAKCAIAAAAy3EnLAAAAFElEQVR42mO4efcGSYhhVMPQ1AAASTOY0FOfoNUAAAAASUVORK5CYII=",
  "base64",
);

test("the owner reshapes their site from the editor", async ({ page, request }) => {
  const site = async () => (await request.get(`/${username}`)).text();
  const saved = () =>
    expect(page.getByRole("status").filter({ hasText: "All changes saved" }).first()).toBeVisible({ timeout: 10_000 });

  await page.goto("/app/profile");
  await openDesign(page);
  const panel = designPanel(page);
  // Controls show for the selected part only.
  await expect(panel.getByRole("button", { name: /^(Move|Hide) / })).toHaveCount(0);
  await selectPart(panel, "Highlights");
  await expect(panel.getByRole("button", { name: "Move Highlights up" })).toBeDisabled();

  // Covers F3: add a section, which lands above Contact; move it up past Experience, hide Experience.
  await selectPart(panel, "Skills and tools");
  await panel.getByRole("button", { name: "Hide Skills and tools" }).click();
  await panel.getByRole("button", { name: "Skills and tools" }).click();
  await selectPart(panel, "Skills and tools");
  await expect(panel.getByRole("button", { name: /^Hide / })).toHaveCount(1);
  await panel.getByRole("button", { name: "Move Skills and tools up" }).focus();
  await page.keyboard.press("Enter");
  await selectPart(panel, "Experience");
  await panel.getByRole("button", { name: "Hide Experience" }).click();
  await saved();
  expect(sectionOrder(await site())).toEqual(["highlights", "projects", "skills", "education", "contact"]);
  // What was hidden says so on its own row, with the way back.
  const experience = page.locator("#group-experience");
  await expect(experience.locator("> summary")).toContainText("2 roles, not on your site");

  // Switching theme changes the public site; the old Settings control is gone.
  await panel.getByRole("button", { name: /^Ledger/ }).click();
  await expect(panel.getByRole("button", { name: /^Ledger/ })).toHaveAttribute("aria-pressed", "true");
  await expect.poll(async () => (await site()).includes('data-theme="ledger"')).toBe(true);
  await page.goto("/app/settings");
  await expect(page.getByRole("heading", { name: "Template" })).toHaveCount(0);

  // Covers AE3: an uploaded image replaces the live site's screenshot; removing it brings it back.
  await page.goto("/app/profile");
  await page.locator("#group-projects > summary").click();
  const before = mediaIn(await site());
  expect(before.size).toBe(1);
  await page.locator("#group-projects input[type=file]").first().setInputFiles({
    name: "work.png",
    mimeType: "image/png",
    buffer: PNG,
  });
  await expect(page.locator("#group-projects").getByRole("button", { name: "Remove image" }).first()).toBeVisible();
  await saved();
  const withUpload = mediaIn(await site());
  expect(withUpload.size).toBe(1);
  expect([...withUpload][0]).not.toBe([...before][0]);
  await page.locator("#group-projects").getByRole("button", { name: "Remove image" }).first().click();
  await saved();
  expect(mediaIn(await site())).toEqual(before);
  // The removed upload is kept for a day, so Undo or an editor tab opened earlier can bring it back;
  // a later save deletes it (unit-tested in src/lib/media/validate.test.ts).
  expect((await request.get([...withUpload][0]!)).status()).toBe(200);
});

test("the owner changes their theme and writes their own CSS", async ({ page, request, browser }) => {
  const site = async () => (await request.get(`/${username}`)).text();
  const panel = designPanel(page);
  const setColor = (label: string, value: string) => pickColour(panel, label, value);

  await page.goto("/app/profile");
  await openDesign(page);

  // The card checks below need the card on the page; the automatic look may have picked the layout without it.
  await selectPart(panel, "Contact");
  await panel.getByLabel("Layout for Contact").selectOption("card");

  // Colours, font and corners reach the public site as the variables the theme resolves to.
  await setColor("Background", "#123456");
  await panel.getByRole("button", { name: /Fraunces/ }).click();
  await panel.getByRole("button", { name: "Soft" }).click();
  await expect
    .poll(async () => {
      const html = await site();
      return ["--site-bg:#123456", "--site-display:var(--font-pair-fraunces)", "--site-radius:0.5rem"].every((v) =>
        html.includes(v),
      );
    })
    .toBe(true);

  // Covers AE1: another theme clears colours and font, keeps corners, and Undo brings the old look back.
  await panel.getByRole("button", { name: /^Studio/ }).click();
  await expect.poll(async () => (await site()).includes('data-theme="studio"')).toBe(true);
  const switched = await site();
  expect(switched).not.toContain("--site-bg:#123456");
  expect(switched).not.toContain("--font-pair-fraunces");
  expect(switched).toContain("--site-radius:0.5rem");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect.poll(async () => (await site()).includes("--site-bg:#123456")).toBe(true);
  expect(await site()).toContain("--font-pair-fraunces");

  // Covers AE3 and AE6: hostile CSS is dropped and listed, the valid rules apply, the card keeps its look.
  const css = [
    "@import url(https://evil.example/x.css);",
    "body { background: url(https://tracker.example/p.gif) }",
    '[data-part="heading"] { color: rgb(1, 2, 3); }',
    '[data-part="card"] { display: none; }',
    ":scope { --site-muted: #ff0000; }",
  ].join("\n");
  await panel.locator("summary", { hasText: "Advanced: custom CSS" }).click();
  const advanced = panel
    .locator("details", { has: page.locator("summary", { hasText: "Advanced: custom CSS" }) })
    .last();
  await advanced.getByLabel("Your CSS", { exact: true }).fill(css);
  await expect(advanced.getByText("Saved", { exact: true })).toBeVisible({ timeout: 10_000 });
  await expect(advanced.getByText("Loads from another website")).toHaveCount(2);
  await expect(advanced.locator("li", { hasText: "@import" })).toBeVisible();

  const visitor = await browser.newContext();
  const reader = await visitor.newPage();
  const requested: string[] = [];
  reader.on("request", (r) => requested.push(r.url()));
  await reader.goto(`/${username}`);
  await expect(reader.locator('[data-part="heading"]').first()).toHaveCSS("color", "rgb(1, 2, 3)");
  expect(requested.filter((u) => /evil\.example|tracker\.example/.test(u))).toEqual([]);
  const card = reader.locator('[data-part="card"]').first();
  await expect(card).toBeVisible();
  const styledCard = await cardColours(reader);
  const sections = await reader.locator("[data-section]").count();

  // Covers AE5: ?css=off shows the page without the owner's styling, says so, and links back.
  await reader.goto(`/${username}?css=off`);
  await expect(reader.getByText("Showing without this owner's custom styling")).toBeVisible();
  await expect(reader.getByRole("link", { name: "See the styled page" })).toHaveAttribute("href", `/${username}`);
  await expect(reader.locator('[data-part="heading"]').first()).not.toHaveCSS("color", "rgb(1, 2, 3)");
  expect(await reader.locator("[data-section]").count()).toBe(sections);
  // AE6: with --site-muted set to red and a rule aimed at the card, the card still shows its usual colours.
  expect(await cardColours(reader)).toBe(styledCard);
  await visitor.close();

  // The owner's own page carries the policy that backs the filter.
  const policy = (await request.get(`/${username}`)).headers()["content-security-policy"] ?? "";
  expect(policy).toContain("img-src 'self' data: blob:");
  expect(policy).toContain("font-src 'self'");
  expect(policy).toContain("style-src 'self' 'unsafe-inline'");
});

test("the editor's preview follows the theme without reloading, and a failed save rolls back", async ({
  page,
  request,
}) => {
  const site = async () => (await request.get(`/${username}`)).text();
  const frame = page.locator('iframe[title^="Preview of your profile"]');
  const preview = async () => (await (await frame.elementHandle())!).contentFrame().then((f) => f!);
  const background = async () =>
    (await preview()).evaluate(() => {
      const root = document.querySelector("[data-site-root]");
      return root ? getComputedStyle(root).backgroundColor : "still loading";
    });

  await page.goto("/app/profile");
  const panel = designPanel(page);
  await openDesign(page);
  await expect(page.frameLocator('iframe[title^="Preview of your profile"]').locator("[data-site-root]")).toBeVisible();

  // A colour change shows in the same document: no reload.
  await (await preview()).evaluate(() => ((window as unknown as { __same: boolean }).__same = true));
  await pickColour(panel, "Background", "#224466");
  await expect.poll(background).toBe("rgb(34, 68, 102)");
  expect(await (await preview()).evaluate(() => (window as unknown as { __same?: boolean }).__same)).toBe(true);
  await expect.poll(async () => (await site()).includes("--site-bg:#224466")).toBe(true);

  // With the save held on the network, the server doesn't have the new colour. A preview that reloads
  // still shows it, because the editor sends what is on screen once the preview says it is ready.
  const held: Route[] = [];
  await page.route("**/app/profile", (route) =>
    route.request().headers()["next-action"] ? void held.push(route) : void route.continue(),
  );
  await pickColour(panel, "Background", "#335577");
  await expect.poll(() => held.length).toBe(1);
  await frame.evaluate((el) => (el as HTMLIFrameElement).contentWindow!.location.reload());
  await expect.poll(background).toBe("rgb(51, 85, 119)");
  expect(await site()).not.toContain("--site-bg:#335577");
  for (const route of held) await route.continue();
  await page.unroute("**/app/profile");
  await expect.poll(async () => (await site()).includes("--site-bg:#335577")).toBe(true);

  // A save that fails returns the controls to the last look the server confirmed, and says so.
  await expect(panel.getByRole("button", { name: "Soft" })).toHaveAttribute("aria-pressed", "true");
  await page.route("**/app/profile", (route) =>
    route.request().headers()["next-action"] ? route.abort() : route.continue(),
  );
  await panel.getByRole("button", { name: "Square" }).click();
  await expect(page.getByText("Couldn't save your theme")).toBeVisible();
  await expect(panel.getByRole("button", { name: "Soft" })).toHaveAttribute("aria-pressed", "true");
  await expect(panel.getByRole("button", { name: "Square" })).toHaveAttribute("aria-pressed", "false");
  await page.unroute("**/app/profile");
  expect(await site()).toContain("--site-radius:0.5rem");
});

test("the CSS panel refuses an oversize sheet and the switch stops it being served", async ({ page, request }) => {
  const site = async () => (await request.get(`/${username}`)).text();
  const served = async () => (await site()).includes("data-owner-css");

  await page.goto("/app/profile");
  const panel = designPanel(page);
  await openDesign(page);
  await panel.locator("summary", { hasText: "Advanced: custom CSS" }).click();
  const advanced = panel
    .locator("details", { has: page.locator("summary", { hasText: "Advanced: custom CSS" }) })
    .last();
  const box = advanced.getByLabel("Your CSS", { exact: true });
  const frame = page.locator('iframe[title^="Preview of your profile"]');
  const previewHeading = async () =>
    (await (await frame.elementHandle())!)
      .contentFrame()
      .then((f) => f!.evaluate(() => getComputedStyle(document.querySelector('[data-part="heading"]')!).color));

  // After a reload, the last saved sheet's drops are listed again.
  await expect(advanced.getByText("Left out of your site")).toBeVisible();
  await expect(advanced.getByText("Loads from another website")).toHaveCount(2);
  await expect.poll(previewHeading).toBe("rgb(1, 2, 3)");
  const sheet = await box.inputValue();

  // Over 16 KiB: refused with the reason, never "Saved", and the site and preview keep the last saved sheet.
  await box.fill(`${sheet}\n/*${"x".repeat(17_000)}*/`);
  await expect(advanced.getByRole("alert")).toContainText(
    "Not saved: over the 16 KiB limit. Your site still uses the last saved version.",
  );
  await expect(advanced.getByText("Saved", { exact: true })).toHaveCount(0);
  expect(await served()).toBe(true);
  expect(await previewHeading()).toBe("rgb(1, 2, 3)");

  // The switch is the way out when CSS breaks a site, so it works even while the text is refused.
  const toggle = advanced.getByRole("switch", { name: "Use my CSS on my site" });
  await toggle.click();
  await expect.poll(served).toBe(false);
  await toggle.click();
  await expect.poll(served).toBe(true);

  // Back under the limit it saves again.
  await box.fill(sheet);
  await expect(advanced.getByText("Saved", { exact: true })).toBeVisible({ timeout: 10_000 });

  // The switch keeps the text but stops serving it, on the site and in the preview, and turning it on restores both.
  await toggle.click();
  await expect.poll(served).toBe(false);
  await expect.poll(previewHeading).not.toBe("rgb(1, 2, 3)");
  await expect(box).toHaveValue(sheet);
  await toggle.click();
  await expect.poll(served).toBe(true);
  await expect.poll(previewHeading).toBe("rgb(1, 2, 3)");
});

/** Holds every server action the profile page sends until the test decides what happens to it. */
async function holdActions(page: Page) {
  const held: Route[] = [];
  await page.route("**/app/profile", (route) =>
    route.request().headers()["next-action"] ? void held.push(route) : void route.continue(),
  );
  return async () => {
    await expect.poll(() => held.length).toBeGreaterThan(0);
    return held.shift()!;
  };
}

test("a change made while a theme switch is saving never leaves the editor on the wrong theme", async ({
  page,
  request,
}) => {
  const site = async () => (await request.get(`/${username}`)).text();
  await page.goto("/app/profile");
  const panel = designPanel(page);
  await openDesign(page);
  const theme = (name: string) => panel.getByRole("button", { name: new RegExp(`^(Aa)?\\s*${name}`) }).first();
  const pressed = (name: string, on: boolean) =>
    expect(theme(name)).toHaveAttribute("aria-pressed", on ? "true" : "false");
  await pressed("Studio", false);
  const next = await holdActions(page);

  // The switch fails while a later change saves: the site kept its old theme, so the editor must show that one.
  await theme("Studio").click();
  const failing = await next();
  await panel.getByRole("button", { name: "Compact" }).click();
  await pressed("Studio", true);
  await failing.abort();
  await expect(page.getByText("Couldn't change your theme")).toBeVisible();
  await (await next()).continue();
  await expect(panel.getByText("Saved", { exact: true }).first()).toBeVisible();
  await pressed("Studio", false);
  expect(await site()).not.toContain('data-theme="studio"');

  // The switch saves and the later change fails: the site has the new theme, so rolling back stops there.
  await theme("Studio").click();
  const switching = await next();
  await panel.getByRole("button", { name: "Airy" }).click();
  await switching.continue();
  await expect(page.getByRole("button", { name: "Undo" })).toBeVisible();
  await (await next()).abort();
  await expect(page.getByText("Couldn't save your theme")).toBeVisible();
  await pressed("Studio", true);
  await expect(panel.getByRole("button", { name: "Compact" })).toHaveAttribute("aria-pressed", "true");
  expect(await site()).toContain('data-theme="studio"');
});

test("typing in the CSS panel is never lost to an upload or a save already on its way", async ({ page, request }) => {
  await page.goto("/app/profile");
  const panel = designPanel(page);
  await openDesign(page);
  await panel.locator("summary", { hasText: "Advanced: custom CSS" }).click();
  const advanced = panel
    .locator("details", { has: page.locator("summary", { hasText: "Advanced: custom CSS" }) })
    .last();
  const box = advanced.getByLabel("Your CSS", { exact: true });
  const saved = advanced.getByText("Saved", { exact: true });
  await expect(box).toBeVisible();
  const next = await holdActions(page);

  // Text typed while an image uploads stays, and the image goes in after it.
  await advanced
    .getByLabel("Choose an image to insert")
    .setInputFiles({ name: "dot.png", mimeType: "image/png", buffer: PNG });
  const upload = await next();
  await box.fill("a { width: 7px }\nb { background: ");
  await upload.continue();
  await expect(box).toHaveValue(/^a \{ width: 7px \}\nb \{ background: url\(\/media\/.+\)$/);

  // A save that finishes after more was typed must not say "Saved" about text it never held.
  await advanced.evaluate((el) => {
    const seen = ((window as unknown as { __saved: string[] }).__saved = []) as string[];
    new MutationObserver(() => {
      if (/^Saved$/m.test((el as HTMLElement).innerText)) seen.push(el.querySelector("textarea")!.value);
    }).observe(el, { childList: true, subtree: true, characterData: true });
  });
  const first = await next();
  await box.fill("a { width: 8px }");
  await first.continue();
  const second = await next();
  expect(await page.evaluate(() => (window as unknown as { __saved: string[] }).__saved)).toEqual([]);
  await second.continue();
  await expect(saved).toBeVisible();
  await page.unroute("**/app/profile");
  await expect.poll(async () => (await (await request.get(`/${username}`)).text()).includes("width: 8px")).toBe(true);
});

test("the owner designs each part of the page, and tries another look and back", async ({ page, request, browser }) => {
  const site = async () => (await request.get(`/${username}?css=off`)).text();
  const panel = designPanel(page);
  await page.goto("/app/profile");
  await openDesign(page);

  // An introduction, a header and a footer of their own.
  await selectPart(panel, "Introduction");
  await panel.getByRole("button", { name: "Poster", exact: true }).click();
  await selectPart(panel, "Header");
  await panel.getByLabel("Layout for Header").selectOption("index");
  await selectPart(panel, "Footer");
  await panel.getByLabel("Layout for Footer").selectOption("signoff");

  // One section's own background, heading and movement. The preview goes to it.
  await selectPart(panel, "Contact");
  await panel.getByLabel("Heading text").fill("Hire me");
  await panel.getByLabel("Background").last().selectOption("invert");
  await panel.getByLabel("Movement").selectOption("rise");
  const tag = async (key: string) => new RegExp(`<section id="${key}"[^>]*>`).exec(await site())?.[0] ?? "";
  await expect.poll(() => tag("contact"), { timeout: 10_000 }).toContain('data-enter="rise"');
  expect(await tag("contact")).toContain('data-surface="invert"');
  expect(await tag("projects")).not.toContain('data-surface="invert"');
  expect(await tag("top")).toContain('data-layout="poster"');
  const html = await site();
  expect(html).toContain("Hire me</h2>");
  expect(html).toMatch(/<header[^>]*data-layout="index"/);
  expect(html).toMatch(/<footer[^>]*data-layout="signoff"/);
  await expect
    .poll(() =>
      page
        .frameLocator('iframe[title^="Preview of your profile"]')
        .locator('[data-section="contact"]')
        .evaluate((el) => el.getBoundingClientRect().top < window.innerHeight),
    )
    .toBe(true);

  // Another look replaces all of that but keeps the words and the order; Undo puts every part back.
  const parts = async () => (await site()).match(/<(?:header|section|footer) [^>]*data-section[^>]*>/g)!.join("\n");
  const look = async () => /data-theme="[^"]*" style="[^"]*"/.exec(await site())![0];
  const [partsBefore, lookBefore] = [await parts(), await look()];
  await panel.getByRole("button", { name: "Try another look" }).click();
  await expect(page.getByText(/^New look: /).first()).toBeVisible();
  await expect.poll(parts, { timeout: 10_000 }).not.toBe(partsBefore);
  expect(await look()).not.toBe(lookBefore);
  expect(await site()).toContain("Hire me</h2>");
  await page.getByRole("button", { name: "Undo" }).first().click();
  await expect.poll(parts, { timeout: 10_000 }).toBe(partsBefore);
  expect(await look()).toBe(lookBefore);

  // The movement: held back below the screen, played on scroll, and never used when a reader asks for less.
  const visitor = await browser.newContext({ viewport: { width: 1280, height: 500 } });
  const reader = await visitor.newPage();
  await reader.goto(`/${username}?css=off`);
  const contact = reader.locator("#contact");
  await expect(contact).toHaveAttribute("data-motion", "wait");
  await contact.scrollIntoViewIfNeeded();
  await expect(contact.locator('[data-part="frame"]')).toHaveCSS("opacity", "1");
  await expect(contact).not.toHaveAttribute("data-motion", /./, { timeout: 5_000 });
  await reader.emulateMedia({ reducedMotion: "reduce" });
  await reader.reload();
  await expect(reader.locator("#contact")).toBeAttached();
  await reader.waitForTimeout(300);
  await expect(reader.locator("[data-motion]")).toHaveCount(0);
  await visitor.close();
});

test("the owner picks a look and a section design in the library, and later edits keep them", async ({
  page,
  request,
}) => {
  test.slow(); // the library loads many whole sites
  const site = async () => (await request.get(`/${username}?css=off`)).text();
  const tag = async (part: string) => new RegExp(`<\\w+ [^>]*data-section="${part}"[^>]*>`).exec(await site())![0];
  const theme = async () => /data-theme="[^"]*" style="[^"]*"/.exec(await site())![0];
  const headline = page.getByLabel("Headline", { exact: true }).first();
  const library = page.getByRole("link", { name: "Library", exact: true });
  const basics = page.locator("#group-basics");
  await page.goto("/app/profile");
  if (!(await headline.isVisible())) await basics.locator("summary").first().click();
  const words = await headline.inputValue();

  // Straight from an unsaved edit to the library: the edit is saved, and the previews show it.
  await headline.fill("Typed on the way out");
  await library.click();
  await expect(page.getByRole("heading", { name: "Dossier", exact: true })).toBeVisible();
  await expect.poll(site, { timeout: 10_000 }).toContain("Typed on the way out");
  const before = { theme: await theme(), hero: await tag("hero") };

  // Looking at other versions changes nothing, and doesn't trap the Back button.
  await page.getByRole("button", { name: "Another version of Dossier" }).click();
  await page.getByRole("button", { name: "Dossier in navy" }).click();
  await expect(page.locator('iframe[src*="recipe=dossier&version=1&palette=navy"]')).toBeAttached();
  expect(await theme()).toBe(before.theme);

  // Using it changes the live site; Undo puts everything back.
  const use = page.getByRole("button", { name: /^(Use this look|On your site): Dossier$/ });
  await use.click();
  await expect(page.getByText("Dossier is now your site's look")).toBeVisible();
  await expect(use).toBeDisabled();
  await expect(page.getByRole("region", { name: "On your site now" })).toContainText("Dossier, in navy");
  await expect.poll(theme).not.toBe(before.theme);
  await page.getByRole("button", { name: "Undo" }).first().click();
  await expect(page.getByText("Put back")).toBeVisible();
  await expect.poll(theme).toBe(before.theme);
  expect(await tag("hero")).toBe(before.hero);

  // The editor was kept alive behind the library. Its next save must not bring the old design back.
  await use.click();
  await expect.poll(theme).not.toBe(before.theme);
  const worn = { theme: await theme(), hero: await tag("hero"), header: await tag("header") };
  await page.goBack();
  await expect(page).toHaveURL(/\/app\/profile$/);
  await headline.fill("Typed after going back");
  await expect.poll(site, { timeout: 10_000 }).toContain("Typed after going back");
  expect({ theme: await theme(), hero: await tag("hero"), header: await tag("header") }).toEqual(worn);

  // One part's design, from the same library.
  await library.click();
  await page.getByRole("tab", { name: "Sections and widgets" }).click();
  await page.getByRole("button", { name: "Footer", exact: true }).click();
  const other = page.getByRole("button", { name: /^Use this design: Footer, / }).and(page.locator(":enabled"));
  const footer = await tag("footer");
  await other.first().click();
  await expect(page.getByText(/^Footer: /)).toBeVisible();
  await expect.poll(() => tag("footer")).not.toBe(footer);
  const chosen = await tag("footer");

  // An empty widget is shown on sample content that never reaches the site, and leads to filling it in.
  await page.getByRole("button", { name: "Working on now", exact: true }).click();
  await expect(page.getByText("Shown with sample content.")).toBeVisible();
  await page.getByRole("button", { name: "Add to your site: Working on now, List" }).click();
  await expect(page.getByText("Working on now added to your site")).toBeVisible();
  expect(await site()).not.toContain("Making refunds arrive");
  await page.getByRole("link", { name: "Fill it in so readers see it" }).click();
  await expect(page.locator("#group-now")).toHaveAttribute("open", "");
  await expect(page.locator("#group-now").getByRole("button", { name: "Add it to your site" })).toHaveCount(0);

  await headline.fill(words);
  await expect.poll(site, { timeout: 10_000 }).not.toContain("Typed after going back");
  expect(await tag("footer")).toBe(chosen);
  expect(await theme()).toBe(worn.theme);

  // Leave the page as the next tests expect it, without the empty widget.
  await page.goto("/app/profile");
  await page.locator("#group-site > summary").click();
  await selectPart(designPanel(page), "Working on now");
  await page.locator("#group-site").getByRole("button", { name: "Hide Working on now" }).click();
  await expect(page.getByText("All changes saved").first()).toBeVisible();
});

test("the design a look replaced can be put back long after the Undo has gone", async ({ page, request }) => {
  const site = async () => (await request.get(`/${username}?css=off`)).text();
  const theme = async () => /data-theme="[^"]*" style="[^"]*"/.exec(await site())![0];
  const parts = async () => (await site()).match(/<(?:header|section|footer) [^>]*data-section[^>]*>/g)!.join("\n");
  const own = { theme: await theme(), parts: await parts() };
  await page.goto("/app/library");

  // Two looks, one after the other: the owner's own mix is what is kept, not the first look.
  await page.getByRole("button", { name: "Use this look: Dossier" }).click();
  await expect(page.getByText("Dossier is now your site's look")).toBeVisible();
  await page
    .getByRole("button", { name: /^Use this look: / })
    .and(page.locator(":enabled"))
    .last()
    .click();
  await expect.poll(theme).not.toBe(own.theme);
  await page.reload();
  const previous = page.getByRole("region", { name: "Your previous design" });
  const back = previous.getByRole("button", { name: "Put it back" });
  await back.click();
  await expect(page.getByText("Your previous design is back")).toBeVisible();
  await expect.poll(theme).toBe(own.theme);
  expect(await parts()).toBe(own.parts);

  // The two trade places, so it can be swapped again.
  await expect(back).toBeEnabled();
  await back.click();
  await expect.poll(theme).not.toBe(own.theme);
  await expect(back).toBeEnabled();
  await back.click();
  await expect.poll(theme).toBe(own.theme);
});

test("the owner adds a gallery, a before-and-after and a booking link", async ({ page, request, browser }) => {
  const site = async () => (await request.get(`/${username}?css=off`)).text();
  const file = (name: string) => ({ name, mimeType: "image/png", buffer: PNG });
  await page.goto("/app/profile");
  await openDesign(page);
  const panel = designPanel(page);
  await panel.getByRole("button", { name: "Gallery", exact: true }).click();

  // The preview shows it straight away, marked as sample content that readers never get.
  const preview = page.frameLocator('iframe[title^="Preview of your profile"]');
  await expect(preview.locator('[data-section="gallery"]')).toBeInViewport();
  await expect(preview.locator("[data-sample-note]")).toContainText("Only you see this");
  await expect(preview.locator("[data-sample-note]")).toBeInViewport({ ratio: 0.95 });
  await expect(panel.locator('[data-row="gallery"] > button')).toBeFocused();
  await expect(page.getByText("All changes saved").first()).toBeVisible();
  await expect(preview.locator('[data-section="gallery"]')).toBeInViewport();
  expect(await site()).not.toMatch(/id="gallery"|data-sample-note/);

  // An empty widget says so and leads to its fields; several pictures go in at once.
  await panel.getByRole("button", { name: "Fill in Gallery" }).click();
  const gallery = page.locator("#group-gallery");
  await gallery.locator("input[type=file]").setInputFiles([file("one.png"), file("two.png")]);
  await expect(gallery.getByLabel("Caption")).toHaveCount(2);
  await gallery.getByLabel("Caption").first().fill("Launch day");

  await expect(preview.getByText("Launch day")).toBeVisible({ timeout: 10_000 });
  await expect(preview.locator("[data-sample-note]")).toHaveCount(0);

  // A widget filled in first can be put on the site from its own fields.
  await page.locator("#group-compare > summary").click();
  const compare = page.locator("#group-compare");
  await compare.getByRole("button", { name: "Add a before and after" }).click();
  await compare.getByLabel("Title").fill("Checkout");
  await compare.locator("input[type=file]").nth(0).setInputFiles(file("before.png"));
  await expect(compare.locator("img")).toHaveCount(1);
  await compare.locator("input[type=file]").nth(1).setInputFiles(file("after.png"));
  await expect(compare.locator("img")).toHaveCount(2);
  await compare.getByRole("button", { name: "Add it to your site" }).click();
  await expect(compare.getByRole("button", { name: "Add it to your site" })).toHaveCount(0);

  await page.locator("#group-booking > summary").click();
  const booking = page.locator("#group-booking");
  await booking.getByRole("button", { name: "Add it to your site" }).click();
  await booking.getByLabel("Booking address").fill("calendly");
  await expect(booking.getByRole("alert")).toContainText("full web address");
  await booking.getByLabel("Booking address").fill("cal.com/example");
  await expect(booking.getByRole("alert")).toHaveCount(0);

  await expect
    .poll(async () => (await site()).includes('href="https://cal.com/example"'), { timeout: 10_000 })
    .toBe(true);
  await expect.poll(async () => (await site()).includes("Launch day")).toBe(true);
  expect(sectionOrder(await site()).slice(-4)).toEqual(["gallery", "compare", "booking", "contact"]);

  // What a reader gets: a picture viewer and a slider, both of which work from the keyboard.
  const visitor = await browser.newContext();
  const reader = await visitor.newPage();
  await reader.goto(`/${username}?css=off`);
  const first = reader.getByRole("link", { name: "Open picture 1 of 2: Launch day" });
  await first.click();
  const viewer = reader.getByRole("dialog", { name: "Picture viewer" });
  await expect(viewer).toContainText("1 of 2");
  await reader.keyboard.press("ArrowRight");
  await expect(viewer).toContainText("2 of 2");
  await reader.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
  await expect(first).toBeFocused();

  const slider = reader.getByRole("slider", { name: "Compare Before and After: Checkout" });
  await slider.focus();
  await reader.keyboard.press("Home");
  await expect(slider).toHaveAttribute("aria-valuetext", "0% Before");
  await visitor.close();
});

test("the owner adds a video, companies, current work, questions and counting numbers", async ({
  page,
  request,
  browser,
}) => {
  const site = async () => (await request.get(`/${username}?css=off`)).text();
  await page.goto("/app/profile");
  const open = async (key: string) => {
    await page.locator(`#group-${key} > summary`).click();
    const group = page.locator(`#group-${key}`);
    await group.getByRole("button", { name: "Add it to your site" }).click();
    return group;
  };

  // An address typed without https:// still finds the video's title.
  const video = await open("video");
  await video.getByRole("button", { name: "Add a video" }).click();
  await video.getByLabel("Video address").fill("youtube.com/watch?v=abc");
  await video.getByLabel("Length").fill("2:40");
  await expect(video.getByLabel("Title", { exact: true })).toHaveValue(/youtube/i);
  await video.getByLabel("Title", { exact: true }).fill("Showreel");

  const logos = await open("logos");
  await logos.getByRole("button", { name: "Add a company" }).click();
  await logos.getByLabel("Company name").fill("Northwind");

  const now = await open("now");
  await now.getByRole("button", { name: "Add something you're working on" }).click();
  await now.getByLabel("What", { exact: true }).fill("Refunds for small shops");

  const faq = await open("faq");
  await faq.getByRole("button", { name: "Add a question" }).click();
  await faq.getByLabel("Question", { exact: true }).fill("How soon can you start?");
  await faq.getByLabel("Answer", { exact: true }).fill("In four weeks.");

  await page.locator("#group-highlights > summary").click();
  const highlights = page.locator("#group-highlights");
  await highlights.getByRole("button", { name: "Add a highlight" }).click();
  await highlights.getByLabel("Number", { exact: true }).last().fill("12,000+");
  await highlights.getByLabel("What it measures").last().fill("merchants served");
  await openDesign(page);
  const panel = designPanel(page);
  const add = panel.getByRole("button", { name: "Highlights", exact: true });
  if (await add.count()) await add.click();
  await selectPart(panel, "Highlights");
  await panel.getByLabel("Layout for Highlights").selectOption("counter");
  await selectPart(panel, "Questions and answers");
  await panel.getByLabel("Layout for Questions and answers").selectOption("accordion");

  await expect
    .poll(
      async () => {
        const html = await site();
        return ["youtube.com/watch?v=abc", "Northwind", "Refunds for small shops", "In four weeks.", "12,000+"].every(
          (text) => html.includes(text),
        );
      },
      { timeout: 10_000 },
    )
    .toBe(true);
  await expect
    .poll(async () => {
      const html = await site();
      return html.includes('data-layout="counter"') && html.includes('data-layout="accordion"');
    })
    .toBe(true);
  expect(sectionOrder(await site()).at(-1)).toBe("contact");

  const visitor = await browser.newContext();
  const reader = await visitor.newPage();
  const elsewhere: string[] = [];
  reader.on("request", (r) => {
    if (!/^(data|blob):/.test(r.url()) && new URL(r.url()).hostname !== "localhost") elsewhere.push(r.url());
  });
  await reader.goto(`/${username}?css=off`);
  await expect(reader.getByRole("link", { name: /Showreel/ })).toContainText("Watch on YouTube, 2:40");
  await reader.locator("#highlights").scrollIntoViewIfNeeded();
  await expect(reader.locator("#highlights")).toContainText("12,000+", { timeout: 5_000 });
  await expect(reader.getByText("In four weeks.")).toBeHidden();
  await reader.getByText("How soon can you start?").click();
  await expect(reader.getByText("In four weeks.")).toBeVisible();
  expect(elsewhere).toEqual([]);
  await visitor.close();
});

/** Presses something with a real mouse at the place it is drawn: the preview is scaled, which `click()` misjudges. */
async function press(page: Page, target: Locator, at?: { x: number; y: number }) {
  await target.scrollIntoViewIfNeeded();
  const box = (await target.boundingBox())!;
  await page.mouse.move(box.x + (at?.x ?? box.width / 2), box.y + (at?.y ?? box.height / 2));
  await page.mouse.down();
  await page.mouse.up();
}

test("the owner works on the page itself: opens a part, adds one between two, drags and undoes", async ({
  page,
  request,
}) => {
  const order = async () => sectionOrder(await (await request.get(`/${username}?css=off`)).text());
  await page.goto("/app/profile");
  const panel = designPanel(page);
  const preview = page.frameLocator('iframe[title^="Preview of your profile"]');
  const previewed = () =>
    preview.locator('main > [data-section]:not([data-section="hero"])').evaluateAll((all) => all.map((el) => el.id));
  await expect(preview.getByRole("button", { name: "Edit Contact" })).toBeAttached();
  const before = await order();
  expect(before.length).toBeGreaterThan(2);
  const [first, second] = before as [string, string];

  // A click on a part opens its row, whatever was clicked, and the page stays where it is.
  await expect(panel).not.toHaveAttribute("open");
  await press(page, preview.locator(`[data-section="${first}"]`), { x: 30, y: 40 });
  await expect(panel.locator(`[data-row="${first}"] > button`)).toBeFocused();
  await expect(panel.locator(`[data-row="${first}"] > button`)).toHaveAttribute("aria-expanded", "true");
  await press(page, preview.locator('[data-section="contact"] a').first());
  await expect(panel.locator('[data-row="contact"] > button')).toHaveAttribute("aria-expanded", "true");
  await expect(preview.locator("[data-site-root]")).toBeVisible();

  // Once that has passed, a later save leaves the preview where the owner scrolled it.
  await page.waitForTimeout(3_500);
  await preview.locator('[data-section="hero"]').evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  const shown = () => page.locator('iframe[title^="Preview of your profile"]').getAttribute("src");
  const earlier = await shown();
  const headline = page.getByLabel("Headline", { exact: true });
  await headline.fill(`${await headline.inputValue()} again`);
  await expect.poll(shown, { timeout: 10_000 }).not.toBe(earlier);
  await page.waitForTimeout(500);
  await expect(preview.locator('[data-section="hero"]')).toBeInViewport();

  // Add here offers what the page lacks, and puts it in that spot, marked and undoable.
  await preview.locator(`[data-section="${first}"]`).scrollIntoViewIfNeeded();
  await press(page, preview.locator(`[data-section="${first}"]`), { x: 30, y: 40 });
  await press(page, preview.locator(`[data-edit-layer] button[aria-label^="Add here"]`).nth(1));
  const menu = page.getByRole("menu", { name: "Add here" });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: "Contact" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await press(page, preview.locator(`[data-edit-layer] button[aria-label^="Add here"]`).nth(1));
  await menu.getByRole("menuitem", { name: "Services and rates" }).click();
  await expect(panel.locator('[data-row="services"] > button')).toBeFocused();
  await expect.poll(previewed).toEqual([first, "services", ...before.slice(1)]);
  await expect(preview.locator("[data-outline=services]")).toBeVisible();
  await expect(preview.locator("[data-outline=services]")).toHaveCount(0);
  await expect(page.getByText("Services and rates added")).toBeVisible();
  await expect(page.getByText("All changes saved").first()).toBeVisible();
  expect(await order()).toEqual(before); // sample content is for the owner alone
  await page.getByRole("button", { name: "Undo" }).click();
  await expect.poll(previewed).toEqual(before);

  // A row dragged above the one before it. Escape puts it back; a drop saves, and can be undone.
  const grip = panel.locator(`[data-drag="${second}"] [data-grip]`);
  const lift = async () => {
    await grip.scrollIntoViewIfNeeded();
    const from = (await grip.boundingBox())!;
    await page.mouse.move(from.x + 20, from.y + 24);
    await page.mouse.down();
    await page.mouse.move(from.x + 20, from.y + 10, { steps: 3 });
    const to = (await panel.locator(`[data-drag="${first}"]`).boundingBox())!;
    await page.mouse.move(from.x + 20, to.y + 6, { steps: 6 });
    await expect(panel.locator("[data-slot-open]")).toHaveCount(1);
  };
  await lift();
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(panel.locator("[data-slot-open]")).toHaveCount(0);
  expect(await panel.locator("[data-drag]").first().getAttribute("data-drag")).toBe(first);
  await lift();
  await page.mouse.up();
  await expect.poll(previewed).toEqual([second, first, ...before.slice(2)]);
  await expect.poll(order).toEqual([second, first, ...before.slice(2)]);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect.poll(order).toEqual(before);

  // These controls belong to the editor: not to the full-size preview, and never to the public page.
  await page.goto("/preview?view=recruiter");
  await expect(page.locator("[data-site-root]")).toBeVisible();
  await expect(page.locator("[data-edit-layer]")).toHaveCount(0);
  expect(await (await request.get(`/${username}?edit=1`)).text()).not.toContain("data-edit-layer");
});

test("a half-typed email is never saved, and the last working one stays on the site", async ({ page, request }) => {
  const site = async () => (await request.get(`/${username}?css=off`)).text();
  await page.goto("/app/profile");
  const contact = page.locator("#group-contact");
  await contact.locator("> summary").click();
  const email = contact.getByLabel("Email", { exact: true });
  await email.fill("ananya@example.com");
  await expect.poll(site, { timeout: 10_000 }).toContain("mailto:ananya@example.com");
  await email.fill("ananya@exam");
  await expect(contact.getByRole("alert")).toHaveCount(0);
  await email.blur();
  await expect(contact.getByRole("alert")).toContainText("Your page still shows ananya@example.com.");
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await page.waitForTimeout(2_000);
  expect(await site()).toContain("mailto:ananya@example.com");
  await email.fill("ananya@example.org");
  await expect(contact.getByRole("alert")).toHaveCount(0);
  await expect.poll(site, { timeout: 10_000 }).toContain("mailto:ananya@example.org");
});

test("changing the link keeps the old one forwarding", async ({ page, request }) => {
  const moved = `${username}-new`;
  await page.goto("/app/settings");
  const field = page.getByRole("textbox", { name: "Your link" });
  await field.fill(moved);
  await page.getByRole("button", { name: "Change link" }).click();
  await expect(page.getByText("Link changed")).toBeVisible();

  // One permanent redirect, keeping the rest of the path.
  const old = await request.get(`/${username}`, { maxRedirects: 0 });
  expect(old.status()).toBe(308);
  expect(new URL(old.headers()["location"]!, "http://x").pathname).toBe(`/${moved}`);
  const pdf = await request.get(`/${username}/resume.pdf`, { maxRedirects: 0 });
  expect(new URL(pdf.headers()["location"]!, "http://x").pathname).toBe(`/${moved}/resume.pdf`);

  await page.goto(`/${username}`);
  expect(new URL(page.url()).pathname).toBe(`/${moved}`);
  await expect(page.getByText("Ananya Rao").first()).toBeVisible();
});

test("the owner renames and reorders skills while adding them", async ({ page, request }) => {
  await page.goto("/app/profile");
  await page.locator("#group-skills > summary").click();
  const group = page.locator("#group-skills");
  const chips = group.locator("li[data-tag]");
  const names = () => chips.evaluateAll((all) => all.map((el) => (el as HTMLElement).dataset.tag));
  while (await chips.count())
    await group
      .getByRole("button", { name: /^Remove / })
      .first()
      .click();

  const add = group.getByLabel("Skills", { exact: true });
  await add.fill("Figma, Research");
  await add.press("Enter");
  await add.fill("Writing");
  await add.press("Enter");
  expect(await names()).toEqual(["Figma", "Research", "Writing"]);

  // Rename in place from the keyboard. A name that is taken is refused; Escape keeps the old one.
  await group.getByRole("button", { name: "Research, rename or move" }).press("Enter");
  await page.keyboard.type("User research");
  await page.keyboard.press("Enter");
  expect(await names()).toEqual(["Figma", "User research", "Writing"]);
  await group.getByRole("button", { name: "Writing, rename or move" }).click();
  await page.keyboard.type("figma");
  await page.keyboard.press("Enter");
  await expect(group.getByRole("alert")).toContainText("already in the list");
  await page.keyboard.press("Escape");
  expect(await names()).toEqual(["Figma", "User research", "Writing"]);

  // Move with the buttons, which leave the name open, then by dragging.
  await group.getByRole("button", { name: "Figma, rename or move" }).click();
  await group.getByRole("button", { name: "Move Figma later" }).click();
  await expect(group.getByLabel("Rename Figma")).toBeVisible();
  await page.keyboard.press("Enter");
  expect(await names()).toEqual(["User research", "Figma", "Writing"]);
  await group.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  const [from, to] = [(await chips.nth(2).boundingBox())!, (await chips.nth(0).boundingBox())!];
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + 10, to.y + to.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect.poll(names).toEqual(["Writing", "User research", "Figma"]);

  // Removing can be undone, in the same place, and readers get the same order.
  await group.getByRole("button", { name: "Remove User research" }).click();
  await page.getByRole("button", { name: "Undo" }).first().click();
  await expect.poll(names).toEqual(["Writing", "User research", "Figma"]);
  await expect
    .poll(
      async () => {
        const html = await (await request.get(`/${username}?css=off`)).text();
        return /<section id="skills"[\s\S]*?<\/section>/.exec(html)?.[0].replace(/<[^>]+>/g, " ") ?? "";
      },
      { timeout: 10_000 },
    )
    .toMatch(/Writing[\s\S]*User research[\s\S]*Figma/);
});
