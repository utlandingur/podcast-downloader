import { test, expect, type Page } from '@playwright/test';

const blocked = (id: string, podcastName = 'Blocked Show') => ({
  podcastId: podcastName === 'Blocked Show' ? 'p1' : 'p2',
  podcastName,
  episodeId: id,
  title: `Blocked ${id}`,
  url: `https://cdn.example.com/${id}.mp3`,
  filename: `${id}.mp3`,
  sizeBytes: 40_000_000,
  key: `${podcastName === 'Blocked Show' ? 'p1' : 'p2'}:${id}`,
  status: 'needsOpen',
  progress: null,
  addedAt: 1,
  finishedAt: 2,
});

// Three episodes the publishers blocked, waiting in Downloads.
const seedQueue = async (page: Page, items = [blocked('a'), blocked('b'), blocked('c', 'Other Show')]) => {
  await page.goto('/');
  await page.evaluate((stored) => {
    localStorage.setItem(
      'download-queue',
      JSON.stringify({
        state: { items: stored, batchId: 1, thanksDismissedForBatch: null },
        version: 1,
      }),
    );
  }, items);
  await page.reload();
};

const openDownloads = async (page: Page) => {
  await page.getByRole('button', { name: /^Downloads: .*Show list$/ }).click();
  return page.getByRole('region', { name: 'Downloads' });
};

test('Open all puts every blocked episode on one page, and Done syncs back', async ({
  page,
}) => {
  await seedQueue(page);
  const downloads = await openDownloads(page);
  await expect(downloads.getByRole('heading', { name: 'Needs you (3)' })).toBeVisible();

  const popupPromise = page.waitForEvent('popup');
  await downloads
    .getByRole('button', { name: 'Open all (3) on one page, opens in a new tab' })
    .click();
  const list = await popupPromise;
  await expect(list).toHaveURL(/\/open-audio\?list=needs/);

  // Every row says "Open again" now.
  await expect(downloads.getByRole('button', { name: 'Open again' })).toHaveCount(3);

  await expect(
    list.getByRole('heading', { name: 'Save 3 episodes from your browser' }),
  ).toBeVisible();
  // Two shows, so grouped by show.
  await expect(list.getByRole('heading', { name: 'Blocked Show', level: 2 })).toBeVisible();
  await expect(list.getByRole('heading', { name: 'Other Show', level: 2 })).toBeVisible();
  const fileLink = list.getByRole('link', { name: 'Episode file: Blocked a' });
  await expect(fileLink).toHaveAttribute('href', 'https://cdn.example.com/a.mp3');
  await expect(list.getByText('0 of 3 done')).toBeVisible();
  // The save page shows no Downloads dock of its own.
  await expect(list.getByRole('button', { name: /^Downloads: / })).toHaveCount(0);

  // Done moves it out of Needs you in the other tab; Undo brings it back.
  await list.getByRole('button', { name: 'Done: Blocked a is saved' }).click();
  await expect(list.getByText('1 of 3 done')).toBeVisible();
  await expect(list.getByRole('link', { name: 'Episode file: Blocked a' })).toHaveCount(0);
  await expect(downloads.getByRole('heading', { name: 'Needs you (2)' })).toBeVisible();
  await expect(downloads.getByRole('heading', { name: 'Downloaded (1)' })).toBeVisible();

  const undo = list.getByRole('button', { name: 'Undo: Blocked a is not saved yet' });
  await undo.click();
  await expect(list.getByText('0 of 3 done')).toBeVisible();
  await expect(downloads.getByRole('heading', { name: 'Needs you (3)' })).toBeVisible();
  // Focus stays on the same button, now Done again.
  await expect(list.getByRole('button', { name: 'Done: Blocked a is saved' })).toBeFocused();

  for (const id of ['a', 'b', 'c']) {
    await list.getByRole('button', { name: `Done: Blocked ${id} is saved` }).click();
  }
  await expect(list.getByRole('heading', { name: 'All saved' })).toBeVisible();
  await expect(downloads.getByRole('heading', { name: /^Needs you/ })).toHaveCount(0);
});

test('with two app tabs open, only the tab that pressed Open all records Done', async ({
  page,
  context,
}) => {
  await seedQueue(page);
  const other = await context.newPage();
  await other.goto('/');
  // Downloads in the other tab changes later: its copy is now out of date.
  await other.getByRole('button', { name: /^Downloads: .*Show list$/ }).click();

  const downloads = await openDownloads(page);
  const popupPromise = page.waitForEvent('popup');
  await downloads.getByRole('button', { name: /^Open all \(3\)/ }).click();
  const list = await popupPromise;
  await expect(
    list.getByRole('heading', { name: 'Save 3 episodes from your browser' }),
  ).toBeVisible();

  const stored = () =>
    list.evaluate(() => localStorage.getItem('download-queue') ?? '');
  let writes = 0;
  await other.exposeFunction('countWrite', () => {
    writes += 1;
  });
  // Count writes made by the other tab.
  await other.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key === 'download-queue') (window as unknown as { countWrite: () => void }).countWrite();
      return original.call(this, key, value);
    };
  });

  await list.getByRole('button', { name: 'Done: Blocked b is saved' }).click();
  await expect(list.getByText('1 of 3 done')).toBeVisible();
  await expect(downloads.getByRole('heading', { name: 'Downloaded (1)' })).toBeVisible();
  await expect.poll(stored).toContain('"savedByHand":true');
  await list.waitForTimeout(300);
  expect(writes).toBe(0);

  // Open all pressed in the other tab: that tab answers from now on.
  const otherDownloads = other.getByRole('region', { name: 'Downloads' });
  await other.reload();
  const reopened = await openDownloads(other);
  const secondPopup = other.waitForEvent('popup');
  await reopened.getByRole('button', { name: /^Open all \(2\)/ }).click();
  await (await secondPopup).close();
  await list.getByRole('button', { name: 'Done: Blocked c is saved' }).click();
  await expect(otherDownloads.getByRole('heading', { name: 'Downloaded (2)' })).toBeVisible();
});

test('after a reload, the Open-all tab answers Done again', async ({ page }) => {
  await seedQueue(page);
  const downloads = await openDownloads(page);
  const popupPromise = page.waitForEvent('popup');
  await downloads.getByRole('button', { name: /^Open all \(3\)/ }).click();
  const list = await popupPromise;

  await page.reload();
  const heldBy = () =>
    list.evaluate(async () =>
      (await navigator.locks.query()).held?.map((lock) => lock.name) ?? [],
    );
  await expect.poll(heldBy).toContain('podcasttomp3-save-list');

  await list.getByRole('button', { name: 'Done: Blocked a is saved' }).click();
  await expect(list.getByText('1 of 3 done')).toBeVisible();
  const reopened = await openDownloads(page);
  await expect(reopened.getByRole('heading', { name: 'Downloaded (1)' })).toBeVisible();
});

test('a Done the Downloads tab never answers is recorded once that tab goes', async ({
  page,
  context,
}) => {
  await seedQueue(page, [blocked('a'), blocked('b')]);
  // A tab that holds the answering role but is asleep (never answers).
  const asleep = await context.newPage();
  await asleep.goto('/open-audio?list=needs');
  await asleep.evaluate(() => {
    void navigator.locks.request('podcasttomp3-save-list', () => new Promise(() => {}));
  });
  await page.goto('/open-audio?list=needs');

  await page.getByRole('button', { name: 'Done: Blocked a is saved' }).click();
  await expect(page.getByText(/1 of 2 done · waiting for your Downloads tab/)).toBeVisible({
    timeout: 8_000,
  });
  // Nothing written over the live tab meanwhile.
  expect(
    await page.evaluate(() => localStorage.getItem('download-queue')),
  ).not.toContain('"savedByHand":true');

  await asleep.close();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('download-queue')), {
      timeout: 12_000,
    })
    .toContain('"savedByHand":true');
  await expect(page.getByText('1 of 2 done', { exact: true })).toBeVisible();
});

test('Done still works when no Downloads tab is open', async ({ page }) => {
  await seedQueue(page, [blocked('a'), blocked('b')]);
  await page.goto('/open-audio?list=needs');
  await page.getByRole('button', { name: 'Done: Blocked b is saved' }).click();
  await expect(page.getByText('1 of 2 done')).toBeVisible();
  // With no tab to answer, the page stores it itself after a short wait.
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('download-queue')))
    .toContain('"savedByHand":true');
  await page.reload();
  await expect(page.getByText('1 of 2 done')).toBeVisible();

  // Back home in the same tab: Downloads picks up the change.
  await page.getByRole('link', { name: 'Back to home' }).click();
  const downloads = await openDownloads(page);
  await expect(downloads.getByRole('heading', { name: 'Needs you (1)' })).toBeVisible();
  await expect(downloads.getByRole('heading', { name: 'Downloaded (1)' })).toBeVisible();
});

test('one blocked episode keeps the plain Open button only', async ({ page }) => {
  await seedQueue(page, [blocked('a')]);
  const downloads = await openDownloads(page);
  await expect(downloads.getByRole('button', { name: 'Open', exact: true })).toBeVisible();
  await expect(downloads.getByRole('button', { name: /^Open all/ })).toHaveCount(0);
});

test('Copy all links copies the ones still to save', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await seedQueue(page);
  await page.goto('/open-audio?list=needs');
  await page.getByRole('button', { name: 'Done: Blocked a is saved' }).click();
  await expect(page.getByText('1 of 3 done')).toBeVisible();
  await page.getByText('Have a lot of episodes?').click();
  await page.getByRole('button', { name: 'Copy all 2 links' }).click();
  await expect(page.getByText('Copied 2 links, one per line.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'https://cdn.example.com/b.mp3\nhttps://cdn.example.com/c.mp3',
  );
});

test('an empty list says how to fill it', async ({ page }) => {
  await page.goto('/open-audio?list=needs');
  await expect(page.getByRole('heading', { name: 'Nothing left to save here' })).toBeVisible();
});

test('feed links that are not web links never become save buttons', async ({ page }) => {
  await seedQueue(page, [
    blocked('a'),
    { ...blocked('x'), url: 'javascript:alert(1)' },
  ]);
  await page.goto('/open-audio?list=needs');
  await expect(page.getByRole('heading', { name: 'Save 1 episode from your browser' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Blocked x/ })).toHaveCount(0);
});
