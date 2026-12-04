import { test, expect } from '@playwright/test';

// Mock show 456 has 120 episodes, "Long Episode 120" (newest) to 1.
const checkbox = (page: import('@playwright/test').Page, n: number) =>
  page.getByRole('checkbox', { name: `Select Long Episode ${n}`, exact: true });

test('episodes come a page at a time, with the total shown', async ({ page }) => {
  await page.goto('/podcasts/v2/456');
  const episodes = page.getByRole('region', { name: 'Episodes' });

  await expect(episodes.getByText('Showing 1–50 of 120').first()).toBeAttached();
  await expect(checkbox(page, 120)).toBeVisible();
  await expect(checkbox(page, 70)).toHaveCount(0);

  const pager = page.getByRole('navigation', { name: 'Episode pages' });
  await pager.getByRole('button', { name: /Next/ }).click();
  await expect(checkbox(page, 70)).toBeVisible();
  await expect(checkbox(page, 120)).toHaveCount(0);
  await expect(pager.getByText('Page 2 of 3')).toBeVisible();

  // Oldest first starts again from page 1.
  await page.getByRole('button', { name: 'Oldest' }).click();
  await expect(checkbox(page, 1)).toBeVisible();
  await expect(pager.getByText('Page 1 of 3')).toBeVisible();

  // Search runs on the server, across every page.
  await page.getByRole('searchbox', { name: 'Search episodes' }).fill('Episode 7');
  await expect(
    episodes.getByText(/21 matches for “Episode 7”/).first(),
  ).toBeAttached();
  await expect(checkbox(page, 77)).toBeVisible();
  await expect(pager).toHaveCount(0);
});

test('shift-click selects and deselects a range', async ({ page }) => {
  await page.goto('/podcasts/v2/456');
  await expect(checkbox(page, 120)).toBeVisible();

  await checkbox(page, 118).click();
  await checkbox(page, 112).click({ modifiers: ['Shift'] });
  for (let n = 112; n <= 118; n += 1) {
    await expect(checkbox(page, n)).toBeChecked();
  }
  await expect(checkbox(page, 119)).not.toBeChecked();
  await expect(checkbox(page, 111)).not.toBeChecked();
  await expect(page.getByText('7 episodes selected')).toBeVisible();

  // Shift-clicking a ticked row unticks back to the last click.
  await checkbox(page, 115).click({ modifiers: ['Shift'] });
  for (let n = 112; n <= 115; n += 1) {
    await expect(checkbox(page, n)).not.toBeChecked();
  }
  await expect(page.getByText('3 episodes selected')).toBeVisible();

  // Clicking the title (the row's label) works the same.
  await page.getByText('Long Episode 110', { exact: true }).click({
    modifiers: ['Shift'],
  });
  await expect(checkbox(page, 110)).toBeChecked();
  await expect(checkbox(page, 111)).toBeChecked();

  // A selection survives changing page.
  await page
    .getByRole('navigation', { name: 'Episode pages' })
    .getByRole('button', { name: /Next/ })
    .click();
  await checkbox(page, 70).click();
  await expect(page.getByText('10 episodes selected')).toBeVisible();
});
