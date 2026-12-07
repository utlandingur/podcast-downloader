import { test, expect } from '@playwright/test';

// Mock show 456 has 120 episodes, "Long Episode 120" (newest) to 1.
const checkbox = (page: import('@playwright/test').Page, n: number) =>
  page.getByRole('checkbox', { name: `Select Long Episode ${n}`, exact: true });

test('episodes load 50 at a time, with the total shown', async ({ page }) => {
  await page.goto('/podcasts/v2/456');
  const episodes = page.getByRole('region', { name: 'Episodes' });

  await expect(episodes.getByText('Showing 50 of 120').first()).toBeAttached();
  await expect(checkbox(page, 120)).toBeVisible();
  await expect(checkbox(page, 70)).toHaveCount(0);

  await episodes.getByRole('button', { name: 'Load 50 more' }).click();
  await expect(checkbox(page, 70)).toBeVisible();
  await expect(checkbox(page, 120)).toBeVisible();
  await expect(episodes.getByText('Showing 100 of 120').first()).toBeAttached();

  await episodes.getByRole('button', { name: 'Load 20 more' }).click();
  await expect(checkbox(page, 1)).toBeVisible();
  await expect(episodes.getByText('120 episodes').first()).toBeAttached();
  await expect(episodes.getByRole('button', { name: /^Load/ })).toHaveCount(0);

  // Oldest first starts again with the first 50.
  await page.getByRole('button', { name: 'Oldest' }).click();
  await expect(checkbox(page, 51)).toHaveCount(0);
  await expect(checkbox(page, 1)).toBeVisible();

  // Search runs on the server, across every page.
  await page.getByRole('searchbox', { name: 'Search episodes' }).fill('Episode 7');
  await expect(
    episodes.getByText(/21 matches for “Episode 7”/).first(),
  ).toBeAttached();
  await expect(checkbox(page, 77)).toBeVisible();
  await expect(episodes.getByRole('button', { name: /^Load/ })).toHaveCount(0);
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

  // Loading more keeps the selection, and ranges reach the new rows.
  await page.getByRole('button', { name: 'Load 50 more' }).click();
  await checkbox(page, 70).click({ modifiers: ['Shift'] });
  await expect(checkbox(page, 70)).toBeChecked();
  await expect(checkbox(page, 90)).toBeChecked();
  await expect(page.getByText('49 episodes selected')).toBeVisible();
});

test('select all reaches past the loaded episodes, up to 100', async ({ page }) => {
  await page.goto('/podcasts/v2/456');
  await expect(checkbox(page, 120)).toBeVisible();
  await page.getByRole('button', { name: /^(Select all|All)$/ }).click();
  const bar = page.getByRole('region', { name: 'Selected episodes' });
  await expect(bar.getByText('100 episodes selected')).toBeVisible();
  await expect(bar.getByText(/100 is the most at once/)).toBeVisible();
  await expect(bar.getByText("That's the limit")).toBeHidden();
  await expect(page.getByRole('button', { name: 'Bulk download' })).toHaveCount(0);

  // Rows loaded later show as ticked; the 101st isn't.
  await page.getByRole('button', { name: 'Load 50 more' }).click();
  await page.getByRole('button', { name: 'Load 20 more' }).click();
  await expect(checkbox(page, 21)).toBeChecked();
  await expect(checkbox(page, 20)).not.toBeChecked();
  await checkbox(page, 20).click();
  await expect(checkbox(page, 20)).not.toBeChecked();
});

test('on phones the search icon opens a search box in place', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/podcasts/v2/456');
  await page.getByRole('button', { name: 'Search podcasts' }).click();
  const box = page.getByRole('combobox', { name: 'Search podcasts' });
  await expect(box).toBeFocused();
  await expect(page).toHaveURL(/\/podcasts\/v2\/456$/);
  await box.fill('planet');
  await box.press('Enter');
  await expect(page).toHaveURL(/\/search\?q=planet/);
  await expect(page.getByRole('link', { name: /Planet Money/ })).toBeVisible();
});
