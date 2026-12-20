import { test, expect } from "@playwright/test";

test("newspaper stories collapse below lg and open the full article", async ({ page }) => {
  await page.goto("/");
  const story = page.locator(".newspaper-story");
  const opening = story.getByText("A respectable man of the web", { exact: false });
  const continuation = story.getByText("With autocommit enabled", { exact: false });
  const read = story.getByRole("button", { name: "Read the full story" });
  for (const width of [390, 1023, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(opening).toBeVisible();
    if (width < 1024) {
      await expect(continuation).toBeHidden();
      await expect(read).toBeVisible();
      await read.click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toContainText("With autocommit enabled");
      await expect(dialog).toContainText("Physicians prescribe rest");
      await page.keyboard.press("Escape");
      await expect(read).toBeFocused();
    } else {
      await expect(continuation).toBeVisible();
      await expect(read).toBeHidden();
    }
  }
});
