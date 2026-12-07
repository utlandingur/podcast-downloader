import { test, expect } from '@playwright/test';

test('blocked episodes wait in Downloads with an Open button', async ({
  page,
}) => {
  await page.route('**/audio-success.mp3', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'audio/mpeg',
      body: 'mock-audio',
    });
  });

  await page.route('**/audio-fail.mp3', async (route) => {
    await route.fulfill({
      status: 404,
      contentType: 'text/plain',
      body: 'not found',
    });
  });

  await page.goto('/podcasts/v2/123');

  await page.getByRole('button', { name: /^(Select all|All)$/ }).click();
  const bar = page.getByRole('region', { name: 'Selected episodes' });
  await expect(bar.getByText('2 episodes selected')).toBeVisible();
  await bar.getByRole('checkbox').check();
  await bar.getByRole('button', { name: 'Download 2 episodes' }).click();

  const downloads = page.getByRole('region', { name: 'Downloads' });
  await expect(
    downloads.getByText('1 saved · 1 to open in a new tab'),
  ).toBeVisible({ timeout: 15_000 });

  const popupPromise = page.waitForEvent('popup');
  await downloads.getByRole('button', { name: 'Open', exact: true }).click();
  const popup = await popupPromise;
  expect(popup.url()).toContain('/open-audio');
  await popup.close();
  await expect(
    downloads.getByRole('button', { name: 'Open again' }),
  ).toBeVisible();
  await expect(page.getByTestId('download-2')).toHaveText(/Open in new tab/i);
});
