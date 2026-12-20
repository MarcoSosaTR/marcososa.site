import { test, expect } from "@playwright/test";

test("the starter portfolio is readable if the API quota is exhausted", async ({ page }) => {
  await page.route("**/api/content", route => route.fulfill({ status: 429 }));
  await page.goto("/resume");
  await expect(page.getByRole("heading", { name: "Thomson Reuters" })).toBeVisible();
  await page.route("**/api/admin/content", route => route.fulfill({ status: 503 }));
  await page.goto("/#admin");
  await expect(page.getByRole("alert")).toContainText("read-only");
  await expect(page.getByLabel("Admin password")).toHaveCount(0);
});

test("alternate portrait loads before hover and swaps without a new request", async ({
  page,
}) => {
  const portraitRequests: string[] = [];
  page.on("request", (request) => {
    if (
      request.resourceType() === "image" &&
      request.url().includes("msosa-1800-thup")
    )
      portraitRequests.push(request.url());
  });
  await page.goto("/");
  const alternate = page.locator(".developer-photo-hover");
  await alternate.evaluate(async (image: HTMLImageElement) => image.decode());
  await expect(alternate).toHaveCSS("opacity", "0");
  expect(portraitRequests).toHaveLength(1);
  await page.evaluate(() => document.fonts.ready);
  await page.locator(".developer-photo-swap").scrollIntoViewIfNeeded();
  const bounds = await page.locator(".developer-photo-swap").boundingBox();
  await page.locator(".developer-photo-swap").hover();
  await expect(alternate).toHaveCSS("opacity", "1");
  expect(portraitRequests).toHaveLength(1);
  expect(await page.locator(".developer-photo-swap").boundingBox()).toEqual(
    bounds,
  );
  await page.mouse.move(0, 0);
  await expect(alternate).toHaveCSS("opacity", "0");
});

test("article dialogs, focus restoration, and note filters work", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Le Dev Gazette", exact: true }),
  ).toBeVisible();
  const project = page.getByRole("button", { name: "View project" }).first();
  await project.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog").getByRole("heading")).toContainText(
    "Flash-Wash",
  );
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(project).toBeFocused();
  await page.getByRole("button", { name: "TypeScript", exact: true }).click();
  await expect(page.locator(".code-note")).toHaveCount(1);
  await expect(page.locator(".code-note")).toContainText(
    "Type-safe component APIs",
  );
  await page
    .getByRole("button", { name: "All notes", exact: true })
    .last()
    .click();
  await expect(page.locator(".code-note")).toHaveCount(5);
  expect(errors).toEqual([]);
});

test("responsive layouts stay within the viewport", async ({ page }) => {
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
    if (width === 390) {
      await page.getByRole("button", { name: "Explore the edition" }).click();
      await page
        .getByRole("link", { name: "Engineering Reports", exact: true })
        .click();
      await expect(
        page.getByRole("button", { name: "Explore the edition" }),
      ).toHaveAttribute("aria-expanded", "false");
      await expect(page).toHaveURL(/#reports$/);
    }
  }
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "artifacts/desktop.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "artifacts/mobile.png", fullPage: true });
});

test("section indexes, case studies and contact dialog show published content", async ({
  page,
}) => {
  await page.goto("/");
  const dialog = page.getByRole("dialog");
  for (const entry of [
    {
      trigger: page.getByRole("button", { name: "The project index" }),
      title: "The project index",
      content: "One entry in this edition.",
    },
    {
      trigger: page.getByRole("button", { name: "All reports" }),
      title: "Engineering Reports",
      content: "2 entries in this edition.",
    },
    {
      trigger: page
        .locator("#reports")
        .getByRole("button", { name: "Read the report" })
        .nth(1),
      title: "Publishing this portfolio from one JSON file",
      content: "Two tabs, one revision",
    },
    {
      trigger: page.getByRole("button", { name: "Let’s talk" }),
      title: "Let’s build something.",
      content: "Tell me what you’re building",
    },
  ]) {
    await entry.trigger.click();
    await expect(dialog.getByRole("heading", { level: 2 })).toHaveText(
      entry.title,
    );
    await expect(dialog).toContainText(entry.content);
    await dialog.getByRole("button", { name: "Close article" }).click();
    await expect(dialog).not.toBeVisible();
    await expect(entry.trigger).toBeFocused();
  }
});

test("the footer links directly to Marco’s GitHub and LinkedIn in both languages", async ({ page }) => {
  await page.goto("/");
  const footer = page.locator("footer");
  for (const language of ["English", "Español"]) {
    await page.getByRole("button", { name: language }).click();
    for (const [name, url] of [
      ["GitHub", "https://github.com/MarcoSosaTR"],
      ["LinkedIn", "https://www.linkedin.com/in/marco-a-sosa/"],
    ]) {
      const link = footer.getByRole("link", { name, exact: true });
      await expect(link).toHaveAttribute("href", url);
      await expect(link).toHaveAttribute("target", "_blank");
    }
  }
});

test("notes keep their numbering and filter state across dialog interactions", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".intro-story > p")).toHaveCount(5);
  await expect(page.locator(".intro-story > p.drop-cap")).toHaveCount(1);
  await expect(
    page.locator(".intro-story > p").first().locator("strong"),
  ).toHaveText("Marco Sosa");
  await page.getByRole("button", { name: "React", exact: true }).click();
  await expect(page.locator(".code-note")).toHaveCount(1);
  await expect(page.locator(".code-note")).toContainText("NOTE 004");
  await page
    .getByRole("button", {
      name: "Read useEffect is not a catch-all",
      exact: true,
    })
    .click();
  await expect(page.getByRole("dialog")).toContainText(
    "Effects synchronize a component",
  );
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "React", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .locator("#notes .section-heading")
    .getByRole("button", { name: "All notes" })
    .click();
  await expect(page.getByRole("dialog")).toContainText(
    "5 entries in this edition.",
  );
  await page.mouse.click(5, 5);
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(page.locator(".code-note")).toHaveCount(5);
});
