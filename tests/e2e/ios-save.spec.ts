import { test, expect } from '@playwright/test';

test.use({
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  viewport: { width: 390, height: 844 },
  hasTouch: true,
});

test('iPhone: a fetched episode waits for Save, which opens the share sheet', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const shared: string[] = [];
    Object.assign(window, { __shared: shared });
    Object.assign(navigator, {
      canShare: () => true,
      share: async ({ files }: { files: File[] }) => {
        shared.push(...files.map((file) => file.name));
      },
    });
  });
  await page.route('**/audio-success.mp3', (route) =>
    route.fulfill({ status: 200, contentType: 'audio/mpeg', body: 'mock-audio' }),
  );

  await page.goto('/podcasts/v2/123');
  const button = page.getByTestId('download-1');
  await button.click();
  await expect(button).toHaveText(/Save/);

  await button.click();
  await expect(button).toHaveText(/Downloaded/);
  const shared = await page.evaluate(
    () => (window as unknown as { __shared: string[] }).__shared,
  );
  expect(shared).toHaveLength(1);
  expect(shared[0]).toMatch(/\.mp3$/);
});
