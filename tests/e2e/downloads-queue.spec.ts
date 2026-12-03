import { test, expect } from '@playwright/test';

test('selected episodes need the personal-use box, and Downloads follows you across pages', async ({
  page,
}) => {
  // Slow enough that downloads are still running after we leave the page.
  await page.route('**/audio-*.mp3', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.fulfill({
      status: 200,
      contentType: 'audio/mpeg',
      body: 'mock-audio',
    });
  });

  await page.goto('/podcasts/v2/123');

  await page.getByRole('checkbox', { name: 'Select Episode One' }).click();
  await page.getByRole('checkbox', { name: 'Select Episode Two' }).click();

  const bar = page.getByRole('region', { name: 'Selected episodes' });
  await expect(bar.getByText('2 episodes selected')).toBeVisible();
  const downloadSelected = bar.getByRole('button', {
    name: 'Download 2 episodes',
  });
  await expect(downloadSelected).toBeDisabled();
  await bar.getByText(/personal listening/).click();
  await downloadSelected.click();
  await expect(bar).toBeHidden();

  const downloads = page.getByRole('region', { name: 'Downloads' });
  await expect(downloads.getByText(/Downloading 1 of 2/)).toBeVisible();

  // Client-side navigation keeps the queue running.
  await page.getByRole('banner').getByRole('link', { name: 'PodcastToMp3', exact: true }).click();
  await page.waitForURL('**/');
  await expect(downloads).toBeVisible();
  await expect(downloads.getByText('All 2 downloaded', { exact: true })).toBeVisible({
    timeout: 15_000,
  });
});

test('unfinished downloads are waiting after a reload', async ({ page }) => {
  let requests = 0;
  await page.route('**/audio-*.mp3', async (route) => {
    requests += 1;
    // The first request never answers, so the download is still in flight
    // when we reload. Later ones succeed.
    if (requests === 1) return;
    await route.fulfill({
      status: 200,
      contentType: 'audio/mpeg',
      body: 'mock-audio',
    });
  });

  await page.goto('/podcasts/v2/123');
  await page.getByTestId('download-1').click();
  await expect(page.getByTestId('download-1')).toHaveText(/Downloading|%/);

  await page.reload();

  // Wide screens show Downloads as a side card on the podcast page.
  const downloads = page.getByRole('region', { name: 'Downloads' });
  await expect(downloads.getByText('Paused · 1 waiting')).toBeVisible();
  await downloads.getByRole('button', { name: 'Resume all' }).click();
  await expect(page.getByTestId('download-1')).toHaveText(/Downloaded/i, {
    timeout: 15_000,
  });
});

test('play opens the mini-player, which stays open across pages', async ({
  page,
}) => {
  await page.goto('/podcasts/v2/123');
  await page
    .getByRole('button', { name: 'Play preview of Episode One' })
    .click();
  const close = page.getByRole('button', { name: 'Close player' });
  await expect(close).toBeVisible();
  await page.getByRole('banner').getByRole('link', { name: 'PodcastToMp3', exact: true }).click();
  await page.waitForURL('**/');
  await expect(close).toBeVisible();
  await close.click();
  await expect(close).toBeHidden();
});
