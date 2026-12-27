import { expect, test, type Page } from "@playwright/test";

/** A phone layout must never scroll sideways. */
async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
}

test("the landing page builds a card as you type", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByLabel("Your name").fill("Ananya Rao");
  await expect(page.getByText(/\/ananya-rao$/).first()).toBeVisible();
  // The same name is on the page, the résumé, the scannable card and the closing card.
  await expect(page.getByText("Ananya Rao", { exact: true })).toHaveCount(5);
  await expectNoSidewaysScroll(page);
});

test("the card shows contact details on the front and turns over by click or keyboard", async ({ page }) => {
  await page.goto("/");
  const card = page.getByRole("button", { name: /^Turn the card/ }).first();
  await expect(card).toHaveAttribute("aria-pressed", "false");
  await expect(card).toHaveAccessibleName(/^Turn the card over.*you@example\.com/);
  await card.click();
  await expect(card).toHaveAttribute("aria-pressed", "true");
  await expect(card).toHaveAccessibleName(/^Turn the card to the front.*\/your-name/);
  await card.press("Enter");
  await expect(card).toHaveAttribute("aria-pressed", "false");
});

test("the card turns with a sideways drag and settles on the nearest face", async ({ page }) => {
  await page.goto("/");
  const card = page.getByRole("button", { name: /^Turn the card/ }).first();
  const box = (await card.boundingBox())!;
  const y = box.y + box.height / 2;
  const dragBy = async (fraction: number) => {
    await page.mouse.move(box.x + box.width * 0.15, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * (0.15 + fraction), y, { steps: 12 });
    await page.waitForTimeout(150); // hold still before letting go: no flick
    await page.mouse.up();
  };

  // 70% of the card's width is 126°: past halfway, so it lands on the back. The drag is not also a click.
  await dragBy(0.7);
  await expect(card).toHaveAttribute("aria-pressed", "true");

  // A short nudge springs back to the same face.
  await dragBy(0.15);
  await expect(card).toHaveAttribute("aria-pressed", "true");
});

test("the example profile renders", async ({ page }) => {
  const res = await page.goto("/demo/minimal");
  expect(res?.status()).toBe(200);
  await expectNoSidewaysScroll(page);
});

test("a link to the landing page has a preview picture", async ({ page, request }) => {
  await page.goto("/");
  const address = await page.locator('meta[property="og:image"]').getAttribute("content");
  const res = await request.get(new URL(address!).pathname);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("image/png");
});

test("the keyboard can skip the header", async ({ page }) => {
  for (const path of ["/", "/demo/minimal", "/demo/monument"]) {
    await page.goto(path);
    const skip = page.getByRole("link", { name: "Skip to content" });
    await skip.focus();
    await expect(skip).toBeInViewport();
    await skip.press("Enter");
    await expect(page.locator("#content")).toBeFocused();
  }
});

test("a site's sections are in a menu on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 760 });
  await page.goto("/demo/minimal");
  const menu = page.getByRole("navigation", { name: "On this page" });
  const button = page.locator("summary", { hasText: "Menu" });
  await expect(menu).toBeHidden();
  await button.click();
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await button.click();
  await menu.getByRole("link", { name: "Contact" }).click();
  await expect(menu).toBeHidden();
  await expect(page).toHaveURL(/#contact$/);
});

test.describe("missing pages are real 404s", () => {
  for (const path of ["/nobody-here", "/x", "/nobody-here/s/abcdefghijkl", "/a.b"]) {
    test(path, async ({ page, request }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBe(404);
      // Said in the first HTML, before any script runs.
      expect(await (await request.get(path)).text()).toMatch(/<title>Page not found[^]*<h1/);
      await expect(page.getByRole("heading", { name: "There's no page here" })).toBeVisible();
    });
  }
});

test("security headers are sent", async ({ request }) => {
  const res = await request.get("/");
  const h = res.headers();
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(h["content-security-policy"]).toContain("frame-ancestors 'self'");
  expect(h["x-powered-by"]).toBeUndefined();
});

test("every page lets images, fonts and styles load only from Corpfolio", async ({ request }) => {
  for (const path of ["/", "/demo/minimal", "/demo/monument"]) {
    const policy = (await request.get(path)).headers()["content-security-policy"] ?? "";
    expect(policy).toContain("img-src 'self' data: blob:");
    expect(policy).toContain("font-src 'self'");
    expect(policy).toContain("style-src 'self' 'unsafe-inline'");
    // One policy header, not two merged with a comma.
    expect(policy).not.toContain(",");
  }
});
