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
  for (const path of ["/", "/demo/minimal", "/demo/monument", "/demo/measured"]) {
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
  for (const path of ["/", "/demo/minimal", "/demo/monument", "/demo/measured"]) {
    const policy = (await request.get(path)).headers()["content-security-policy"] ?? "";
    expect(policy).toContain("img-src 'self' data: blob:");
    expect(policy).toContain("font-src 'self'");
    expect(policy).toContain("style-src 'self' 'unsafe-inline'");
    // One policy header, not two merged with a comma.
    expect(policy).not.toContain(",");
  }
});

test("the sculpture moves as the page is scrolled and comes back to its still picture", async ({ page }) => {
  const steps = page.waitForResponse((r) => /\/art\/stack-dark-move-\d+\.bin$/.test(r.url()));
  await page.goto("/demo/monument");
  expect((await steps).ok()).toBe(true);
  const art = page.locator("[data-part='stage'] > .site-art");
  await expect(art).not.toHaveAttribute("data-moving");
  await page.evaluate(() => window.scrollTo({ top: window.innerHeight * 0.4, behavior: "instant" }));
  await expect(art).toHaveAttribute("data-moving");
  // Both lamps are drawn, not left blank.
  const lit = () =>
    art.evaluate((el) =>
      [...el.querySelectorAll("canvas")].map((canvas) => {
        const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
        return data.some((value, i) => i % 4 === 0 && value > 100);
      }),
    );
  await expect.poll(lit).toEqual([true, true]);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(art).not.toHaveAttribute("data-moving");
});

test("a reader who asks for less motion never downloads the movement", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (r) => asked.push(r.url()));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/demo/monument", { waitUntil: "networkidle" });
  await page.evaluate(() => window.scrollTo({ top: window.innerHeight * 0.4, behavior: "instant" }));
  await page.waitForTimeout(500);
  expect(asked.filter((url) => url.includes("-move-"))).toEqual([]);
  await expect(page.locator("[data-part='stage'] canvas")).toHaveCount(0);
});

test("a reader can go back along a career, by pointer or by finger", async ({ page, isMobile }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/demo/measured");
  const field = page.locator(".site-field[data-live]");
  const flag = field.locator(".site-flag");
  // The opening sweep ends at today.
  await expect(flag).toContainText("Now");
  await expect(flag).toContainText("Lead product designer");
  const box = (await field.boundingBox())!;
  const [x, y] = [box.x + box.width * 0.1, box.y + box.height * 0.7];
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.move(x, y);
  await expect(flag).toContainText("Studio Kiln");
  await expect(flag).toContainText("2018");
  // A pointer that leaves lets the line go back to today.
  if (!isMobile) {
    await page.mouse.move(box.x + box.width / 2, 5);
    await expect(flag).toContainText("Now");
  }
  expect(errors).toEqual([]);
});

test("a project's figure follows its story, one step open at a time", async ({ page }) => {
  await page.goto("/demo/measured");
  const project = page.locator(".site-case").first();
  const filled = () =>
    project
      .locator(".site-hundred > i")
      .evaluateAll((squares) => squares.filter((s) => getComputedStyle(s, "::before").opacity === "1").length);
  await project.scrollIntoViewIfNeeded();
  await expect.poll(filled).toBe(38);
  await project.locator("summary", { hasText: "The problem" }).click();
  await expect(project.locator("details[open]")).toHaveCount(1);
  await expect.poll(filled).toBe(0);
  await project.locator("summary", { hasText: "Result" }).click();
  await expect.poll(filled).toBe(38);
});

test("the header marks the section being read", async ({ page, isMobile }) => {
  test.skip(isMobile, "a phone has the menu instead");
  await page.goto("/demo/measured");
  const nav = page.getByRole("navigation", { name: "On this page" });
  await nav.getByRole("link", { name: "Experience" }).click();
  await expect(nav.locator("[aria-current]")).toHaveText("Experience");
  // Its heading is clear of the header, which stays at the top.
  await expect(page.getByRole("heading", { name: "Experience" })).toBeInViewport({ ratio: 1 });
});
