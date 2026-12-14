import { expect, test } from "@playwright/test";

/*
 * The whole owner journey, in order, against one local-mode account:
 * sign up, fill the setup steps, publish, share a private link, see it
 * opened, turn it off and back on. Runs on desktop only (see
 * playwright.config.ts): local mode has one built-in account.
 */
/** The og:image address in a page's HTML. */
function previewImage(html: string) {
  const m = /<meta property="og:image" content="([^"]+)"/.exec(html);
  expect(m, "page has an og:image").not.toBeNull();
  return m![1]!.replace(/&amp;/g, "&");
}

test.describe.configure({ mode: "serial" });

const username = "ananya-e2e";

test("a new owner sets up, publishes and shares their page", async ({ page, browser, request }) => {
  // Onboarding
  await page.goto("/app");
  await expect(page.getByRole("heading", { name: "Choose your link" })).toBeVisible();
  await page.getByLabel("Your name").fill("Ananya Rao");
  await page.getByLabel(/What you do/).fill("Product designer for fintech");
  await page.getByLabel("Link", { exact: true }).fill(username);
  await expect(page.getByText(`/${username} is yours if you want it.`)).toBeVisible();
  await page.getByRole("button", { name: "Create my profile" }).click();
  await expect(page).toHaveURL(/\/app\/profile$/);

  // Unpublished pages are not public.
  expect((await request.get(`/${username}`)).status()).toBe(404);

  // Setup steps
  const checklist = page.locator("section[aria-labelledby=setup-title]");
  await expect(checklist).toBeVisible();
  const publish = checklist.getByRole("button", { name: "Publish" });
  await expect(publish).toBeDisabled();

  // Each unfinished step opens its section and focuses the first field.
  await checklist.getByRole("button", { name: /Add one result with a number/ }).click();
  await page.getByRole("button", { name: "Add a highlight", exact: true }).click();
  await page.getByRole("textbox", { name: "Number", exact: true }).fill("40%");
  await page.getByRole("textbox", { name: "What it measures" }).fill("faster checkout");
  await checklist.getByRole("button", { name: /Add a role or a project/ }).click();
  await page.getByRole("button", { name: "Add a role", exact: true }).click();
  await page.getByRole("textbox", { name: "Role", exact: true }).fill("Senior designer");
  await page.getByRole("textbox", { name: "Company", exact: true }).fill("Razorpay");
  await expect(page.getByRole("status").filter({ hasText: "All changes saved" }).first()).toBeVisible({
    timeout: 10_000,
  });
  await expect(checklist.getByText("4 of 5 done")).toBeVisible();

  await expect(publish).toBeEnabled();
  await publish.click();
  await expect(page.getByText("Your page is live")).toBeVisible();

  // The public page, its preview image and its downloads
  const pub = await request.get(`/${username}`);
  expect(pub.status()).toBe(200);
  expect(await pub.text()).toContain("Ananya Rao");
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
