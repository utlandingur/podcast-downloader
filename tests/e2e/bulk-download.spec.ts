import { test, expect } from '@playwright/test';

test('select all then Download adds episodes to Downloads and saves them one by one', async ({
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

  await page.getByRole('button', { name: /^(Select all|All)$/ }).click();
  const bar = page.getByRole('region', { name: 'Selected episodes' });
  await expect(bar.getByText('2 episodes selected')).toBeVisible();
  await bar.getByRole('checkbox').check();
  await bar.getByRole('button', { name: 'Download 2 episodes' }).click();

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

test('on phones Escape closes the Downloads sheet and returns focus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/audio-*.mp3', (route) =>
    route.fulfill({ status: 200, contentType: 'audio/mpeg', body: 'mock-audio' }),
  );
  await page.goto('/podcasts/v2/123');
  await page.getByRole('button', { name: 'Select all' }).click();
  const bar = page.getByRole('region', { name: 'Selected episodes' });
  // Click the wording: on phones Next's dev badge covers the box itself.
  await bar.getByText(/personal listening/).click();
  await expect(bar.getByRole('checkbox')).toBeChecked();
  await bar.getByRole('button', { name: 'Download 2 episodes' }).click();

  const sheet = page.getByRole('region', { name: 'Downloads' });
  await expect(sheet.getByText('All 2 downloaded', { exact: true })).toBeVisible({
    timeout: 15_000,
  });
  await page.keyboard.press('Escape');
  const pill = page.getByRole('button', { name: /^Downloads: .*Show list$/ });
  await expect(pill).toBeVisible();

  await pill.click();
  await expect(sheet).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(pill).toBeFocused();
});
