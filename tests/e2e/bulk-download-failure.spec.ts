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

  // Grouped by state. Clear on Downloaded keeps the one still to open.
  await expect(downloads.getByRole('heading', { name: 'Needs you (1)' })).toBeVisible();
  await expect(downloads.getByRole('heading', { name: 'Downloaded (1)' })).toBeVisible();
  await downloads.getByRole('button', { name: 'Clear downloaded episodes from this list' }).click();
  await expect(downloads.getByRole('heading', { name: /^Downloaded/ })).toHaveCount(0);
  await expect(downloads.getByRole('button', { name: 'Open again' })).toBeVisible();

  // Clear all empties the list.
  await downloads.getByRole('button', { name: 'Clear all' }).click();
  await expect(downloads.getByText(/Episodes you download line up here/)).toBeVisible();
});

test('Cancel all asks once, then stops everything left', async ({ page }) => {
  // Downloads never finish, so they're still running when we cancel.
  await page.route('**/audio-*.mp3', () => {});
  await page.goto('/podcasts/v2/123');
  await page.getByRole('button', { name: /^(Select all|All)$/ }).click();
  const bar = page.getByRole('region', { name: 'Selected episodes' });
  await bar.getByText(/personal listening/).click();
  await bar.getByRole('button', { name: 'Download 2 episodes' }).click();

  const downloads = page.getByRole('region', { name: 'Downloads' });
  await expect(downloads.getByRole('heading', { name: 'Downloading (1)' })).toBeVisible();
  await expect(downloads.getByRole('heading', { name: 'Waiting (1)' })).toBeVisible();
  await downloads.getByRole('button', { name: 'Cancel all' }).click();
  await downloads.getByRole('button', { name: 'Cancel 2 downloads?' }).click();
  await expect(downloads.getByText(/Episodes you download line up here/)).toBeVisible();
  await expect(page.getByTestId('download-1')).not.toHaveText(/Downloading|%/);
});

test('the save page shows this browser\'s steps', async ({ page }) => {
  await page.goto(
    '/open-audio?url=https%3A%2F%2Fcdn.example.com%2Fep.mp3&title=Blocked%20Episode',
  );
  await expect(page.getByRole('heading', { name: 'Blocked Episode' })).toBeVisible();
  await expect(page.getByText('How to save it in Chrome or Edge')).toBeVisible();
  // A plain click points at the steps instead of just playing the file.
  await page.getByRole('link', { name: 'Episode file' }).click();
  await expect(page).toHaveURL(/open-audio/);
  await expect(page.getByText('Right-click the button instead, as below.')).toBeVisible();
  await page.getByText('Using a different browser?').click();
  await expect(page.getByText('Choose “Download Linked File”.')).toBeVisible();
});
