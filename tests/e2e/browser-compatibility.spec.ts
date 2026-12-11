import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('a real browser download contains the expected bytes', async ({ page }) => {
  const bytes = Buffer.from('mock-audio');
  await page.route('**/audio-success.mp3', (route) => route.fulfill({
    status: 200,
    contentType: 'audio/mpeg',
    headers: { 'access-control-allow-origin': '*' },
    body: bytes,
  }));
  await page.goto('/podcasts/v2/123');
  const button = page.getByTestId('download-1');
  const downloadPromise = page.waitForEvent('download');
  await button.click();
  const download = await downloadPromise;
  expect(await download.failure()).toBeNull();
  expect(download.suggestedFilename()).toMatch(/\.mp3$/i);
  const path = await download.path();
  expect(path).not.toBeNull();
  expect(await readFile(path!)).toEqual(bytes);
  await expect(button).toHaveText(/Downloaded/i);
});

test('selection and bulk download remain usable without ResizeObserver', async ({ page }) => {
  // A feature-gap simulation, not a historical Safari engine.
  await page.addInitScript(() => {
    Object.defineProperty(window, 'ResizeObserver', { configurable: true, value: undefined });
  });
  await page.route('**/audio-*.mp3', (route) => route.fulfill({
    status: 200, contentType: 'audio/mpeg',
    headers: { 'access-control-allow-origin': '*' }, body: 'mock-audio',
  }));
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/podcasts/v2/123');
  await page.getByRole('checkbox', { name: 'Select Episode One' }).click();
  await page.getByRole('checkbox', { name: 'Select Episode Two' }).click();
  const bar = page.getByRole('region', { name: 'Selected episodes' });
  await bar.getByRole('checkbox').check();
  await bar.getByRole('button', { name: 'Download 2 episodes' }).click();
  await expect(page.getByTestId('download-1')).toHaveText(/Downloaded/i);
  await expect(page.getByTestId('download-2')).toHaveText(/Downloaded/i);
  expect(errors.filter((error) => /ResizeObserver/.test(error))).toEqual([]);
});
