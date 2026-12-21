import { test, expect } from "@playwright/test";

test("loads a joke and keeps it while other portfolio interactions run", async ({
  page,
}) => {
  let requests = 0;
  await page.route("**/api/dad-joke", (route) => {
    requests++;
    return route.fulfill({
      json: {
        joke: "Why did the developer go broke? Because they used up all their cache.",
      },
    });
  });
  await page.goto("/");
  await expect(page.locator(".dad-joke")).toContainText(
    "Because they used up all their cache.",
  );
  // React StrictMode may cancel and restart the initial development request.
  const requestsAfterLoad = requests;
  expect(requestsAfterLoad).toBeGreaterThan(0);
  await page.getByRole("button", { name: "View project" }).first().click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".dad-joke")).toContainText(
    "Because they used up all their cache.",
  );
  expect(requests).toBe(requestsAfterLoad);
});

test("switching languages keeps English and Spanish jokes cached separately", async ({
  page,
}) => {
  const english = "I tried to catch some fog. I mist.";
  const spanish = "¿Cómo se despiden los químicos?\nÁcido un placer.";
  const requests: string[] = [];
  await page.route("**/api/dad-joke*", (route) => {
    const { search } = new URL(route.request().url());
    requests.push(search);
    return route.fulfill({
      json: { joke: search === "?lang=es" ? spanish : english },
    });
  });
  await page.goto("/");
  const card = page.locator(".dad-joke");
  await expect(card).toContainText(english);
  // StrictMode can restart the first request during development.
  expect(requests.length).toBeGreaterThan(0);
  expect(requests.every((search) => search === "")).toBe(true);
  requests.length = 0;

  await page.getByRole("button", { name: "Español" }).click();
  await expect(card).toContainText(
    /¿Cómo se despiden los químicos\?\n+Ácido un placer\./,
    { useInnerText: true },
  );
  await expect(card).not.toContainText(english);
  await page.getByRole("button", { name: "English" }).click();
  await expect(card).toContainText(english);
  await expect(card).not.toContainText("Ácido un placer.");
  await page.getByRole("button", { name: "Español" }).click();
  await expect(card).toContainText("Ácido un placer.");
  expect(requests).toEqual(["?lang=es"]);
});

test("an unavailable Spanish joke uses the local Spanish fallback", async ({
  page,
}) => {
  const english = "English joke";
  await page.route("**/api/dad-joke", (route) =>
    route.fulfill({ json: { joke: english } }),
  );
  await page.route("**/api/dad-joke?lang=es", (route) =>
    route.fulfill({ json: { joke: null } }),
  );
  await page.goto("/");
  const card = page.locator(".dad-joke");
  await expect(card).toContainText(english);
  const [response] = await Promise.all([
    page.waitForResponse("**/api/dad-joke?lang=es"),
    page.getByRole("button", { name: "Español" }).click(),
  ]);
  await response.finished();
  await expect(card).toContainText("¿Qué le dijo un bit al otro?");
  await expect(card).toContainText("¡Nos vemos en el bus!");
  await expect(card).not.toContainText(english);
});

for (const scenario of ["empty", "error", "malformed"] as const) {
  test(`shows the formatted fallback for an ${scenario} response`, async ({
    page,
  }) => {
    await page.route("**/api/dad-joke", (route) =>
      scenario === "error"
        ? route.fulfill({ status: 503, body: "Unavailable" })
        : route.fulfill({
            json: scenario === "empty" ? { joke: " " } : { wrong: true },
          }),
    );
    await page.goto("/");
    const card = page.locator(".dad-joke");
    await expect(card).toContainText("Why do seagulls fly over the ocean?");
    await expect(card).toContainText(
      "Because if they flew over the bay, they’d be bagels!",
    );
    await expect(card.locator("strong")).toHaveText("bagels");
  });
}

test("places the joke below the note on large screens and beside it at medium widths", async ({
  page,
}) => {
  await page.route("**/api/dad-joke", (route) =>
    route.fulfill({ json: { joke: null } }),
  );
  for (const width of [1440, 900, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    const note = await page.locator(".editor-note").boundingBox();
    const joke = await page.locator(".dad-joke").boundingBox();
    expect(note).not.toBeNull();
    expect(joke).not.toBeNull();
    if (width === 900)
      expect(joke!.x).toBeGreaterThan(note!.x + note!.width - 5);
    else expect(joke!.y).toBeGreaterThan(note!.y + note!.height - 5);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
  }
});
