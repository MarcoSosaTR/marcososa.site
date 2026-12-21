import { test, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('the built Node app publishes through the editor and serves the saved JSON', async ({ page }) => {
  const directory = await mkdtemp(join(tmpdir(), 'gazette-production-'));
  const file = join(directory, 'content.json');
  const reservation = createServer();
  await new Promise<void>(resolve => reservation.listen(0, '127.0.0.1', resolve));
  const port = (reservation.address() as { port: number }).port;
  await new Promise<void>(resolve => reservation.close(() => resolve()));
  const child = spawn(process.execPath, ['server/index.mjs'], {
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', ADMIN_PASSWORD: 'production-test-only', CONTENT_FILE: file, API_NINJAS_KEY: '', DISABLE_JOKEAPI: '1' },
    stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
  });
  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Production server did not start')), 10_000);
      child.once('error', error => { clearTimeout(timer); reject(error); });
      child.once('exit', () => { clearTimeout(timer); reject(new Error('Production server exited before startup')); });
      child.stdout.once('data', () => { clearTimeout(timer); resolve(); });
    });
    await page.goto(`http://127.0.0.1:${port}/#admin`);
    const privateUrl = 'http://127.0.0.1:' + port + '/api/admin/content';
    const origin = 'http://127.0.0.1:' + port;
    await page.goto(origin + '/case-studies/microfrontends-module-federation');
    await expect(page.getByRole('dialog')).toContainText('Remote ownership');
    await page.route('https://jsonplaceholder.typicode.com/**', route => route.abort());
    await page.goto(origin + '/resume');
    await expect(page).toHaveURL(origin + '/#experience');
    await expect(page.getByRole('heading', { name: 'Thomson Reuters' })).toBeVisible();
    for (const anchor of ['react-hook-form-project-inquiry', 'tanstack-form-enterprise-project-brief']) {
      await page.goto(origin + '/technical-notes#' + anchor);
      await expect(page.getByRole('dialog')).toContainText('Project inquiry');
    }
    await page.goto(origin + '/technical-notes#todo-useeffect-to-tanstack-query');
    await expect(page.getByRole('dialog')).toContainText('Try the refactor');
    await page.goto(origin + '/#admin');
    await expect(page.getByRole('heading', { name: 'The editor’s desk' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Duplicate profile/ })).toHaveCount(0);
    expect((await page.request.get(privateUrl)).status()).toBe(401);
    await page.getByLabel('Admin password').fill('incorrect');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('alert')).toContainText('Incorrect password');
    await page.getByLabel('Admin password').fill('production-test-only');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('button', { name: /Duplicate profile/ })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Senior Web Application Developer' })).toBeVisible();
    await expect(page.locator('.admin-profile')).toHaveCount(0);
    await page.getByRole('button', { name: 'Spanish translations' }).click();
    await page.getByRole('textbox', { name: 'Senior Web Application Developer', exact: true }).fill('Desarrollador de aplicaciones web');
    await page.context().clearCookies();
    await page.getByRole('button', { name: 'Save & publish' }).click();
    await expect(page.getByText(/Session expired/)).toBeVisible();
    await page.getByLabel('Admin password').fill('production-test-only');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByText('● Unsaved changes')).toBeVisible();
    await page.getByRole('button', { name: 'Save & publish' }).click();
    await expect(page.getByRole('status')).toContainText('Senior Web Application Developer is now the live edition');
    expect(JSON.parse(await readFile(file, 'utf8')).profiles[0].es['Senior Web Application Developer']).toBe('Desarrollador de aplicaciones web');
    expect(JSON.parse(await readFile(`${file}.bak`, 'utf8')).profiles[0].es).toBeUndefined();
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page.getByLabel('Admin password')).toBeVisible();
    expect((await page.request.get(privateUrl)).status()).toBe(401);
    await page.getByRole('link', { name: 'Back to edition' }).click();
    await expect(page.locator('.edition-line')).toContainText('WEB DEVELOPMENT');
    await page.reload();
    await expect(page.locator('.edition-line')).toContainText('WEB DEVELOPMENT');
    await expect(page.locator('.photo-role')).toHaveText('Senior Web Application Developer');
    await page.getByRole('button', { name: 'Español' }).click();
    await expect(page.locator('.photo-role')).toHaveText('Desarrollador de aplicaciones web');
    await expect(page.locator('.edition-line')).toContainText('DESARROLLO WEB');
    const response = await page.request.get(`http://127.0.0.1:${port}/api/content`);
    expect((await response.json()).document.activeProfileId).toBe('web-developer');
  } finally {
    if (child.exitCode === null) { const stopped = new Promise(resolve => child.once('exit', resolve)); child.kill(); await stopped; }
    if (!directory.startsWith(join(tmpdir(), 'gazette-production-'))) throw new Error('Unexpected temporary path');
    await rm(directory, { recursive: true, force: true });
  }
});
