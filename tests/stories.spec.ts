import { test, expect } from '@playwright/test';

test('Flash-Wash shows the real booking screen and links, with a shareable story', async ({ page }) => {
  await page.goto('/');
  const project = page.locator('#projects .project-card').first();
  await expect(project).toContainText('COMPLETED');
  await project.locator('img').evaluate((img: HTMLImageElement) => img.decode());
  await expect(project.getByRole('link', { name: /GitHub/ })).toHaveAttribute('href', 'https://github.com/MarcoSosaTR/flashwash');
  await expect(project.getByRole('link', { name: /Live demo/ })).toHaveAttribute('href', 'https://flashwash.marcososa.site/');
  await project.screenshot({ path: 'artifacts/flash-card.png' });
  await project.getByRole('button', { name: /View project/ }).click();
  await expect(page).toHaveURL(/#article\/flash-wash$/);
  await page.reload();
  await expect(page.getByRole('dialog')).toContainText('mock API');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
});

test('case study keeps the architecture, deployment examples and live gallery', async ({ page }) => {
  await page.goto('/#article/microfrontends-module-federation');
  const story = page.getByRole('dialog');
  await expect(story).toContainText('header-app (Remote, port 3000)');
  await expect(story.getByRole('link', { name: /Live demo/ })).toHaveAttribute('href', 'https://microfrontends.marcososa.site');
  await expect(story.getByRole('link', { name: /GitHub/ })).toHaveAttribute('href', 'https://github.com/MarcoSosaTR/microfrontends-demo');
  await expect(story.locator('pre').first()).toContainText('ModuleFederationPlugin');
  await story.getByRole('button', { name: 'Remote _headers file' }).click();
  await expect(story).toContainText('Access-Control-Allow-Origin');
  await expect(story.getByRole('heading', { name: 'Takeaways' })).toBeVisible();
});

test('Todo preserves local edits across reloads, switches examples, and fits a phone', async ({ page }) => {
  await page.route('https://jsonplaceholder.typicode.com/**', route => route.fulfill({ json: [
    { id: 1, title: 'A task from the API', completed: true }, { id: 2, title: 'Another task', completed: false },
  ] }));
  await page.goto('/#article/todo-useeffect-to-tanstack-query');
  const story = page.getByRole('dialog');
  const task = story.getByRole('checkbox', { name: 'A task from the API' });
  await expect(task).toBeChecked();
  await task.click();
  await expect(task).not.toBeChecked();
  const response = page.waitForResponse(/jsonplaceholder/);
  await story.getByRole('button', { name: 'Reload list' }).click();
  await response;
  await expect(task).not.toBeChecked();
  await story.getByRole('button', { name: 'Reset changes' }).click();
  await expect(task).toBeChecked();
  await expect(story.locator('pre')).toContainText('new AbortController()');
  await story.getByRole('button', { name: 'After · TanStack Query' }).click();
  await expect(story.locator('pre')).toContainText('queryFn: fetchTodos');
  await expect(story.locator('.hljs-keyword').first()).toBeVisible();
  for (const width of [1280, 360]) {
    await page.setViewportSize({ width, height: 820 });
    await story.evaluate(el => el.scrollTop = 0);
    expect(await story.evaluate(el => el.scrollWidth <= el.clientWidth)).toBeTruthy();
    await page.screenshot({ path: 'artifacts/todo-' + width + '.png' });
  }
  await page.getByRole('button', { name: 'Close article' }).click();
  await expect(story).not.toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

test('a failed demo request leaves the story and offline sample usable', async ({ page }) => {
  await page.route('https://jsonplaceholder.typicode.com/**', route => route.abort());
  await page.goto('/#article/todo-useeffect-to-tanstack-query');
  const story = page.getByRole('dialog');
  await expect(story.getByRole('status')).toContainText('sample tasks');
  await story.getByRole('checkbox').first().uncheck();
  await expect(story.getByRole('checkbox').first()).not.toBeChecked();
  await expect(story).toContainText('Tradeoffs');
});
