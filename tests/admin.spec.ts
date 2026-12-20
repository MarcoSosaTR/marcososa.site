import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const seed = JSON.parse(await readFile('public/content/default.json', 'utf8'));

test.beforeEach(async ({ context }) => {
  let document = structuredClone(seed);
  let revision = 'initial';
  await context.route('**/api/admin/content', route => route.fulfill({ json: { document, revision } }));
  await context.route('**/api/content', async route => {
    if (route.request().method() === 'PUT') {
      expect(route.request().headers()['if-match']).toBe(revision);
      document = route.request().postDataJSON(); revision += '-saved';
      return route.fulfill({ json: { revision } });
    }
    return route.fulfill({ json: { document, revision, authentication: 'local' } });
  });
});

test('courses are editable once and shared across profiles', async ({ page }) => {
  await page.goto('/#admin');
  await page.getByRole('button', { name: 'Courses', exact: true }).click();
  await page.getByLabel('Course title').first().fill('Edited IBM course');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Remove course' }).last().click();
  await page.getByRole('button', { name: 'Add course' }).click();
  await page.getByLabel('Course title').last().fill('New course example');
  await page.getByLabel('Issuer', { exact: true }).last().fill('Example');
  await page.getByLabel('Month issued').last().fill('2027-01');
  await page.getByLabel('Credential URL').last().fill('https://example.org/credential');
  await page.getByRole('button', { name: /Duplicate profile/ }).click();
  await page.getByRole('button', { name: 'Use this profile' }).click();
  await page.getByRole('button', { name: 'Save & publish' }).click();
  await expect(page.getByRole('status')).toContainText('Saved.');
  await page.getByRole('link', { name: 'Back to edition' }).click();
  await expect(page.locator('.courses h3')).toHaveText(['New course example', 'Edited IBM course']);
});

test('edits work history without changing another profile', async ({ page }) => {
  await page.goto('/#admin');
  await page.getByRole('button', { name: /Duplicate profile/ }).click();
  await page.getByRole('button', { name: 'Senior Web Application Developer ● Active on save' }).click();
  await page.locator('.admin-section-select').filter({ hasText: 'Professional Experience' }).click();
  await page.getByText('Thomson Reuters · Aug 2024 – Nov 2025').click();
  await page.getByRole('textbox', { name: 'Position', exact: true }).fill('Edited role');
  await page.getByLabel('Résumé headline').fill('Software Developer');
  await page.getByLabel('Résumé phone').fill('');
  await page.getByLabel('Technical skills 1', { exact: true }).fill('Software testing');
  await page.getByRole('button', { name: 'Save & publish' }).click();
  await expect(page.getByRole('status')).toContainText('Saved.');
  await page.getByRole('link', { name: 'Back to edition' }).click();
  await expect(page.locator('#experience')).toContainText('Edited role');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /Download résumé/ }).click();
  const { PDFDocument } = await import('pdf-lib');
  const pdf = await PDFDocument.load(await readFile((await (await download).path())!));
  expect(pdf.getTitle()).toBe('Marco A. Sosa — Software Developer');
  expect(pdf.getPage(0).node.Annots()?.size()).toBe(6);
  await page.goto('/#admin');
  await page.getByRole('button', { name: /Senior Web Application Developer copy/ }).click();
  await page.locator('.admin-section-select').filter({ hasText: 'Professional Experience' }).click();
  await page.getByText('Thomson Reuters · Aug 2024 – Nov 2025').click();
  await expect(page.getByRole('textbox', { name: 'Position', exact: true })).toHaveValue('Senior Software Development Engineer');
});

test('switches profiles, publishes all content, and retains the selection after reload', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto('/#admin');
  await expect(page.locator('.admin-profiles')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Use this profile' })).toHaveCount(0);
  await page.getByRole('button', { name: /Duplicate profile/ }).click();
  await page.getByRole('button', { name: 'Profile & masthead' }).click();
  await page.getByLabel('Profile name', { exact: true }).fill('Alternate edition');
  await page.getByLabel('Edition label').fill('TEST EDITION');
  await page.getByRole('button', { name: 'Use this profile' }).click();
  await page.getByRole('button', { name: 'Save & publish' }).click();
  await expect(page.getByRole('status')).toContainText('Alternate edition is now the live edition');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Alternate edition', exact: false })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('link', { name: 'Back to edition' }).click();
  await expect(page.locator('.edition-line')).toContainText('TEST EDITION');
  await expect(page.locator('.intro h2')).toContainText('The Greeks knew it.');
  await expect(page.locator('.masthead-side.right')).toContainText('PHP · SYMFONY · SQL');
  expect(errors).toEqual([]);
});

test('adds, edits, reorders, hides and removes sections without stale navigation', async ({ page }) => {
  await page.goto('/#admin');
  await page.getByRole('button', { name: 'Add section', exact: false }).click();
  await page.getByLabel('Section title', { exact: true }).fill('Experience');
  await page.getByRole('button', { name: 'Add paragraphs', exact: false }).click();
  await page.getByLabel('Paragraphs 1', { exact: true }).fill('Building useful software since 2020.');
  await page.getByRole('button', { name: 'Move Experience up', exact: true }).click();
  await page.getByRole('button', { name: 'Hide Engineering Reports', exact: true }).click();
  await page.getByRole('button', { name: 'Save & publish' }).click();
  await expect(page.getByRole('status')).toContainText('Saved.');
  await page.getByRole('link', { name: 'Back to edition' }).click();
  await expect(page.getByRole('heading', { name: 'Experience', exact: true })).toBeVisible();
  await expect(page.getByText('Building useful software since 2020.')).toBeVisible();
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Experience', exact: true })).toBeVisible();
  await expect(page.locator('#reports')).toHaveCount(0);
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Engineering Reports' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Edit edition' }).click();
  await page.getByRole('button', { name: /Experience Text section/ }).click();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Remove section' }).click();
  await page.getByRole('button', { name: 'Save & publish' }).click();
  await expect(page.getByRole('status')).toContainText('Saved.');
  await page.getByRole('link', { name: 'Back to edition' }).click();
  await expect(page.getByRole('heading', { name: 'Experience', exact: true })).toHaveCount(0);
});

test('edits articles, exports JSON, and rejects an invalid import without losing the draft', async ({ page }) => {
  await page.goto('/#admin');
  await page.getByRole('button', { name: /Featured Projects Projects/ }).click();
  await page.getByText('01 / Flash-Wash', { exact: false }).click();
  await page.getByRole('textbox', { name: 'Article title', exact: true }).fill('My edited project');
  await page.getByLabel('Import JSON file').setInputFiles({ name: 'broken.json', mimeType: 'application/json', buffer: Buffer.from('{"version":9}') });
  await expect(page.getByRole('alert')).toContainText('unsupported format');
  await expect(page.getByRole('textbox', { name: 'Article title', exact: true })).toHaveValue('My edited project');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export JSON', exact: false }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('default.json');
  const exported = JSON.parse(await readFile((await download.path())!, 'utf8'));
  expect(exported.profiles[0].sections.find((s: { id: string }) => s.id === 'projects').items[0].title).toBe('My edited project');
  await page.getByRole('button', { name: 'Save & publish' }).click();
  await expect(page.getByRole('status')).toContainText('Saved.');
  await page.getByRole('link', { name: 'Back to edition' }).click();
  await expect(page.getByRole('heading', { name: 'My edited project' })).toBeVisible();
});

test('duplicates a profile, imports JSON, and stays usable on narrow screens', async ({ page }) => {
  await page.goto('/#admin');
  await page.getByRole('button', { name: 'Duplicate profile', exact: false }).click();
  await page.getByRole('button', { name: 'Profile & masthead' }).click();
  await page.getByLabel('Profile name', { exact: true }).fill('Custom edition');
  await page.getByLabel('Author name').fill('Custom author');
  const imported = structuredClone(seed); imported.profiles[0].name = 'Imported edition';
  page.once('dialog', dialog => dialog.accept());
  await page.getByLabel('Import JSON file').setInputFiles({ name: 'edition.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(imported)) });
  await expect(page.getByRole('status')).toContainText('JSON imported');
  await page.getByRole('button', { name: 'Save & publish' }).click();
  await expect(page.getByRole('status')).toContainText('Imported edition is now the live edition');
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  }
  await page.getByRole('button', { name: /^Sections/ }).click();
  await page.screenshot({ path: 'artifacts/admin-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'artifacts/admin-mobile.png', fullPage: true });
});

test('failed saves retain edits and explain the error', async ({ page }) => {
  await page.route('**/api/content', async route => {
    if (route.request().method() === 'PUT') return route.fulfill({ status: 409, json: { error: 'Content changed in another editor. Export your draft, then reload before saving.' } });
    return route.fallback();
  });
  await page.goto('/#admin');
  await page.getByRole('button', { name: 'Hide Code Notes', exact: true }).click();
  await page.getByRole('button', { name: 'Save & publish' }).click();
  await expect(page.getByRole('alert')).toContainText('Content changed');
  await expect(page.getByText('● Unsaved changes')).toBeVisible();
});

test('the editor can update an imported code example and preserve its interactive demo', async ({ page }) => {
  await page.goto('/#admin');
  await page.getByRole('button', { name: /Code Notes Code notes/ }).click();
  await page.getByText('01 / Todo Refactor', { exact: false }).click();
  await page.getByText('Before and after', { exact: true }).click();
  await page.getByRole('textbox', { name: 'Code', exact: true }).first().fill('const example = "<b>Plain text</b>"');
  await page.getByRole('button', { name: 'Save & publish' }).click();
  await expect(page.getByRole('status')).toContainText('Saved.');
  await page.route('https://jsonplaceholder.typicode.com/**', route => route.abort());
  await page.goto('/#article/todo-useeffect-to-tanstack-query');
  await expect(page.locator('dialog pre')).toContainText('<b>Plain text</b>');
  await expect(page.locator('dialog pre b')).toHaveCount(0);
  await expect(page.getByRole('checkbox').first()).toBeVisible();
});

test('a static host cannot unlock the editor', async ({ page }) => {
  await page.route('**/api/admin/content', route => route.fulfill({ status: 404, body: 'Not found' }));
  await page.goto('/#admin');
  await expect(page.getByRole('alert')).toContainText('static portfolio is read-only');
  await expect(page.getByRole('button', { name: 'Save & publish' })).toHaveCount(0);
  await expect(page.getByLabel('Admin password')).toHaveCount(0);
});

test('canceling navigation repeatedly preserves an unsaved draft', async ({ page }) => {
  await page.goto('/#admin');
  await page.getByRole('button', { name: 'Hide Code Notes', exact: true }).click();
  for (let attempt = 0; attempt < 2; attempt++) {
    const dialogPromise = page.waitForEvent('dialog');
    await page.getByRole('link', { name: 'Back to edition' }).click();
    await (await dialogPromise).dismiss();
    await expect(page).toHaveURL(/#admin$/);
    await expect(page.getByText('● Unsaved changes')).toBeVisible();
  }
});
