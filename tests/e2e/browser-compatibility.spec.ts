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

test('the selection bar reports its new height without a window resize', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 840 });
  await page.addInitScript(() => {
    Object.defineProperty(window, 'ResizeObserver', { configurable: true, value: undefined });
  });
  await page.goto('/podcasts/v2/123');
  await page.getByRole('checkbox', { name: 'Select Episode One' }).click();
  const bar = page.getByRole('region', { name: 'Selected episodes' });
  await expect(bar).toBeVisible();
  await page.getByRole('checkbox', { name: 'Select Episode Two' }).click();
  await expect(bar.getByRole('checkbox')).toBeVisible();
  await expect.poll(() => bar.evaluate((element) => {
    const height = element.getBoundingClientRect().height + 12;
    const offset = document.documentElement.style.getPropertyValue('--selection-bar-height');
    return parseFloat(offset) - height;
  })).toBe(0);
});

test('episodes load and offer a manual save without a native AbortController', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'AbortController', { configurable: true, value: undefined });
  });
  await page.goto('/podcasts/v2/123');
  const button = page.getByTestId('download-1');
  await button.click();
  await expect(button).toHaveText(/Open in new tab/i);
});

test('an existing session loads when BroadcastChannel is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'BroadcastChannel', { configurable: true, value: undefined });
  });
  await page.route('**/api/auth/session', (route) => route.fulfill({
    json: {
      user: { name: 'Test listener', email: 'listener@example.com' },
      expires: new Date(Date.now() + 60_000).toISOString(),
    },
  }));
  await page.route('**/api/user', (route) => route.fulfill({ json: {} }));
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Your library (signed in)' })).toBeVisible();
});

for (const unavailable of ['storage', 'storage writes', 'tab coordination', 'BroadcastChannel construction', 'Web Locks permission'] as const) {
  test(`manual saves stay in Downloads without ${unavailable}`, async ({ page }) => {
    await page.addInitScript((missing) => {
      if (missing === 'storage') {
        Object.defineProperty(window, 'localStorage', {
          configurable: true,
          get() { throw new DOMException('Blocked', 'SecurityError'); },
        });
      } else if (missing === 'storage writes') {
        const setItem = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
          if (key === 'download-queue') throw new DOMException('Full', 'QuotaExceededError');
          setItem.call(this, key, value);
        };
      } else if (missing === 'tab coordination') {
        Object.defineProperty(navigator, 'locks', { configurable: true, value: undefined });
        Object.defineProperty(window, 'BroadcastChannel', { configurable: true, value: undefined });
      } else if (missing === 'BroadcastChannel construction') {
        window.BroadcastChannel = class extends BroadcastChannel {
          constructor(name: string) {
            if (name === 'download-queue') throw new DOMException('Blocked', 'SecurityError');
            super(name);
          }
        };
      } else {
        const denied = () => Promise.reject(new DOMException('Blocked', 'SecurityError'));
        Object.defineProperty(navigator, 'locks', {
          configurable: true, value: { query: denied, request: denied },
        });
      }
    }, unavailable);
    await page.route('**/audio-*.mp3', (route) => route.abort());
    await page.goto('/podcasts/v2/123');
    await page.getByRole('checkbox', { name: 'Select Episode One' }).click();
    await page.getByRole('checkbox', { name: 'Select Episode Two' }).click();
    const bar = page.getByRole('region', { name: 'Selected episodes' });
    await bar.getByRole('checkbox').check();
    await bar.getByRole('button', { name: 'Download 2 episodes' }).click();
    await page.getByRole('button', { name: 'Open all (2) on one page', exact: true }).click();

    await expect(page).toHaveURL(/\/open-audio\?list=needs&queue=live$/);
    await expect(page.getByRole('link', { name: /^Episode file:/ })).toHaveCount(2);
    await page.getByRole('button', { name: 'Done: Episode One is saved' }).click();
    await page.getByRole('button', { name: 'Back to Downloads' }).click();
    await expect(page.getByTestId('download-1')).toHaveText('Downloaded');
    await expect(page.getByTestId('download-2')).toHaveText('Open in new tab');
  });
}

test('the same-tab save list leaves the rest of the batch running', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'locks', { configurable: true, value: undefined });
  });
  let releaseAudio!: () => void;
  const pendingAudio = new Promise<void>((resolve) => { releaseAudio = resolve; });
  let transfers = 0;
  await page.route('**/long-*.mp3', async (route) => {
    if (!route.request().url().endsWith('/long-118.mp3')) return route.abort();
    transfers++;
    await pendingAudio;
    await route.fulfill({
      status: 200, contentType: 'audio/mpeg',
      headers: { 'access-control-allow-origin': '*' }, body: 'mock-audio',
    });
  });
  try {
    await page.goto('/podcasts/v2/456');
    for (const number of [120, 119, 118]) {
      await page.getByRole('checkbox', { name: `Select Long Episode ${number}` }).click();
    }
    const bar = page.getByRole('region', { name: 'Selected episodes' });
    await bar.getByRole('checkbox').check();
    await bar.getByRole('button', { name: 'Download 3 episodes' }).click();
    await expect.poll(() => transfers).toBe(1);
    await page.getByRole('button', { name: 'Open all (2) on one page', exact: true }).click();
    await expect(page).toHaveURL(/\/open-audio\?list=needs&queue=live$/);

    const download = page.waitForEvent('download');
    releaseAudio();
    expect(await (await download).failure()).toBeNull();
    expect(transfers).toBe(1);
  } finally {
    releaseAudio();
  }
});
