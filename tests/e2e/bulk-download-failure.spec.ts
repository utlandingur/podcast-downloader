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

const SAVE_PAGE =
  '/open-audio?url=https%3A%2F%2Fcdn.example.com%2Fep.mp3&title=Blocked%20Episode';

test.describe('Safari on Mac', () => {
  test.use({
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  });
  test('the save page gives Safari steps', async ({ page }) => {
    await page.goto(SAVE_PAGE);
    await expect(page.getByText('How to save it in Safari on Mac')).toBeVisible();
    await expect(page.getByText('Choose “Download Linked File”.')).toBeVisible();
    await expect(page.getByText(/⋮|three dots/i)).toHaveCount(0);
    await page.getByRole('link', { name: 'Episode file' }).click();
    await expect(page.getByText('Right-click the button instead, as below.')).toBeVisible();
  });
});

test.describe('iPhone', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  });
  test('the save page gives touch-and-hold steps', async ({ page }) => {
    await page.goto(SAVE_PAGE);
    await expect(page.getByText('How to save it in iPhone and iPad')).toBeVisible();
    await expect(page.getByText('Tap “Download Linked File”.').first()).toBeVisible();
    await expect(page.getByText('Find it in the Files app, in Downloads.')).toBeVisible();
    await page.getByRole('link', { name: 'Episode file' }).tap();
    await expect(page.getByText('Touch and hold the button instead, as below.')).toBeVisible();
  });
});

test('the file link points at the real episode, ready to save', async ({ page }) => {
  await page.goto(SAVE_PAGE);
  const link = page.getByRole('link', { name: 'Episode file' });
  await expect(link).toHaveAttribute('href', 'https://cdn.example.com/ep.mp3');
  await expect(link).toHaveAttribute('download', '');
});

test('plain-http files (e.g. BBC) warn that the browser may ask to Keep', async ({ page }) => {
  await page.goto(SAVE_PAGE);
  await expect(page.getByText(/unencrypted link/)).toHaveCount(0);
  await page.goto('/open-audio?url=http%3A%2F%2Fopen.live.bbc.co.uk%2Fep.mp3&title=BBC');
  await expect(page.getByText(/unencrypted link.*Choose Keep/)).toBeVisible();
});

test('a long Downloaded list folds while others run; Remove all empties Waiting', async ({
  page,
}) => {
  let served = 0;
  await page.route('**/*.mp3', async (route) => {
    served += 1;
    if (served <= 4) {
      return route.fulfill({ status: 200, contentType: 'audio/mpeg', body: 'x' });
    }
    // Later downloads hang, so the batch is still running.
  });
  await page.goto('/podcasts/v2/456');
  for (let n = 120; n >= 113; n -= 1) {
    await page.getByRole('checkbox', { name: `Select Long Episode ${n}`, exact: true }).click();
  }
  const bar = page.getByRole('region', { name: 'Selected episodes' });
  await bar.getByText(/personal listening/).click();
  await bar.getByRole('button', { name: 'Download 8 episodes' }).click();

  const downloads = page.getByRole('region', { name: 'Downloads' });
  await expect(downloads.getByRole('heading', { name: 'Downloaded (4)' })).toBeVisible({
    timeout: 15_000,
  });
  await expect(downloads.getByText('Long Episode 120', { exact: true })).toHaveCount(0);
  await downloads.getByRole('button', { name: 'Show 4 downloaded episodes' }).click();
  await expect(downloads.getByText('Long Episode 120', { exact: true })).toBeVisible();

  await expect(downloads.getByRole('heading', { name: 'Waiting (3)' })).toBeVisible();
  await downloads.getByRole('button', { name: 'Remove all waiting episodes' }).click();
  await expect(downloads.getByRole('heading', { name: /^Waiting/ })).toHaveCount(0);
  await expect(downloads.getByRole('heading', { name: 'Downloading (1)' })).toBeVisible();
  await expect(downloads.getByRole('heading', { name: 'Downloaded (4)' })).toBeVisible();
});
