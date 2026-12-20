import { expect, test } from '@playwright/test';

test('recent courses show both issuers and link directly to their credentials in both languages', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('main > section:first-child');
  await expect(section.getByRole('heading', { name: 'Recent courses' })).toBeVisible();
  const ibm = section.getByRole('listitem').first();
  const anthropic = section.getByRole('listitem').last();
  await expect(ibm).toContainText('Issued Dec 2026');
  await expect(anthropic).toContainText('Issued Nov 2026');
  await expect(ibm.getByRole('link', { name: /Show credential Artificial Intelligence Fundamentals/ }))
    .toHaveAttribute('href', 'https://www.credly.com/badges/faa45392-fe00-4611-a9bd-79879b51bce2/linked_in_profile');
  await expect(anthropic.getByRole('link', { name: /Show credential Claude Academy: AI capabilities and limitations/ }))
    .toHaveAttribute('href', 'https://academy.claude.com/verify/e59cda93137002c1694da1c2ac3148a8');
  await expect(section.locator('img')).toHaveCount(2);
  for (const logo of await section.locator('img').all()) {
    await expect.poll(() => logo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  }
  await page.getByRole('button', { name: 'Español' }).click();
  await expect(section).toContainText('Cursos recientes');
  await expect(ibm).toContainText('dic 2026');
  await expect(anthropic).toContainText('nov 2026');
  await expect(section.getByRole('link', { name: /Ver credencial/ })).toHaveCount(2);
  await section.getByText('ID de credencial').click();
  await expect(section.getByText('e59cda93137002c1694da1c2ac3148a8')).toBeVisible();
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(section).toBeInViewport({ ratio: 1 });
    expect(await section.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  }
});
