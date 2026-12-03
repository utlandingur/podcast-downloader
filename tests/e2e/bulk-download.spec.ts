import { test, expect } from '@playwright/test';

test('bulk download adds episodes to Downloads and saves them one by one', async ({
  page,
}) => {
  await page.route('**/audio-*.mp3', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    await route.fulfill({
      status: 200,
      contentType: 'audio/mpeg',
      body: 'mock-audio',
    });
  });

  await page.goto('/podcasts/v2/123');

  await page.getByRole('button', { name: 'Bulk download' }).click();
  await page.getByRole('button', { name: 'Add to Downloads' }).click();

  const downloads = page.getByRole('region', { name: 'Downloads' });
  await expect(downloads).toBeVisible();
  await expect(downloads.getByText(/Downloading 1 of 2/)).toBeVisible();
  await expect(downloads.getByText('All 2 downloaded', { exact: true })).toBeVisible({
    timeout: 15_000,
  });
  // Thank-you card only once everything has finished.
  await expect(downloads.getByText('All 2 downloaded.')).toBeVisible();
  await downloads.getByRole('button', { name: 'Not now' }).click();
  await expect(downloads.getByText('All 2 downloaded.')).toBeHidden();

  await expect(page.getByTestId('download-1')).toHaveText(/Downloaded/i);
  await expect(page.getByTestId('download-2')).toHaveText(/Downloaded/i);
});
