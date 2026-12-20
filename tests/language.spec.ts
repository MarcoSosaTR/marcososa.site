import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const seed = JSON.parse(await readFile('public/content/default.json', 'utf8'));

test('Spanish is a per-reader choice that persists across reloads and narrow layouts', async ({ page, browser }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Español' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page.locator('#about')).toContainText('Soy Marco Sosa, desarrollador sénior de aplicaciones web');
  await expect(page.locator('.dad-joke')).toContainText('El chiste del día');
  await expect(page.locator('#projects')).toContainText('Proyectos destacados');
  await expect(page.locator('#projects')).toContainText('COMPLETADO');
  await expect(page.locator('.newspaper-story')).toContainText('INGENIERO WEB PIERDE LA RAZÓN');
  await page.getByRole('button', { name: 'Índice de proyectos' }).click();
  await expect(page.getByRole('dialog')).toContainText('Una entrada en esta edición.');
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Español' })).toHaveAttribute('aria-pressed', 'true');
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), String(width)).toBeTruthy();
    if ([390, 1440].includes(width)) await page.screenshot({ path: 'artifacts/es-' + width + '.png' });
  }
  await page.getByRole('button', { name: 'Explora la edición' }).click();
  await page.getByRole('link', { name: 'Reportes de ingeniería', exact: true }).click();
  await expect(page).toHaveURL(/#reports$/);
  const other = await browser.newPage();
  await other.goto('/');
  await expect(other.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true');
  await other.close();
});

test('switching an open article preserves the URL, active example and checked tasks', async ({ page }) => {
  await page.route('https://jsonplaceholder.typicode.com/**', route => route.abort());
  await page.goto('/#article/todo-useeffect-to-tanstack-query');
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('checkbox').first().uncheck();
  await dialog.getByRole('button', { name: 'After · TanStack Query' }).click();
  const source = await dialog.locator('pre').textContent();
  await dialog.getByRole('button', { name: 'Español' }).click();
  await expect(dialog).toContainText('Antes y después');
  await expect(dialog.getByRole('button', { name: 'Después · TanStack Query' })).toHaveAttribute('aria-pressed', 'true');
  await expect(dialog.locator('pre')).toHaveText(source!);
  await expect(dialog.getByRole('checkbox').first()).not.toBeChecked();
  await expect(page).toHaveURL(/#article\/todo-useeffect-to-tanstack-query$/);
  await dialog.getByRole('button', { name: 'Cerrar artículo' }).click();
  await page.goto('/#article/microfrontends-module-federation');
  await expect(dialog).toContainText('Dos aplicaciones, una página');
  await expect(dialog).toContainText('Configuración de federación de header-app');
  await dialog.getByRole('button', { name: 'English' }).click();
  await expect(dialog).toContainText('Two applications, one page');
});

test('an editor can publish a Spanish translation without altering the English source or session', async ({ page }) => {
  let document = structuredClone(seed);
  const section = document.profiles[0].sections.find((s: { id: string }) => s.id === 'projects');
  section.items[0].summary = 'A custom summary';
  await page.route('**/api/admin/content', route => route.fulfill({ json: { document, revision: 'test' } }));
  await page.route('**/api/content', route => {
    if (route.request().method() === 'PUT') document = route.request().postDataJSON();
    return route.fulfill({ json: { document, revision: 'saved' } });
  });
  await page.goto('/#admin');
  await page.getByRole('button', { name: 'Spanish translations' }).click();
  await page.getByLabel('Choose content').selectOption('projects');
  await page.getByRole('textbox', { name: 'A custom summary', exact: true }).fill('Un resumen personalizado');
  await page.getByRole('button', { name: 'Español' }).click();
  await expect(page.getByRole('textbox', { name: 'A custom summary', exact: true })).toHaveValue('Un resumen personalizado');
  await page.setViewportSize({ width: 360, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  await page.getByRole('button', { name: 'Guardar y publicar' }).click();
  await expect(page.getByRole('status')).toContainText('Cambios guardados');
  await page.getByRole('link', { name: 'Volver a la edición' }).click();
  await expect(page.locator('#projects')).toContainText('Un resumen personalizado');
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.locator('#projects')).toContainText('A custom summary');
  expect(document.profiles[0].sections.find((s: { id: string }) => s.id === 'projects').items).toEqual(section.items);
});

test('login remains protected and can be used in Spanish', async ({ page }) => {
  await page.route('**/api/admin/content', route => route.fulfill({ status: 401, json: { error: 'Sign in to edit this edition.' } }));
  await page.route('**/api/admin/session', route => route.fulfill({ status: 401, json: { error: 'Incorrect password. Please try again.' } }));
  await page.goto('/#admin');
  await page.getByRole('button', { name: 'Español' }).click();
  await page.getByLabel('Contraseña de administración').fill('bad');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page.getByRole('alert')).toContainText('Contraseña incorrecta');
  await expect(page.getByRole('button', { name: 'Guardar y publicar' })).toHaveCount(0);
});
