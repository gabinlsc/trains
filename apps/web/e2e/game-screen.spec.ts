import { expect, test } from '@playwright/test';

test('le bandeau affiche le jour et l’heure, et la pause fige l’horloge', async ({ page }) => {
  await page.goto('/carte');
  await expect(page.getByText('Jour 1')).toBeVisible();
  await expect(page.getByText(/Jour 1 · \d\d:\d\d/)).toBeVisible();
  const pause = page.getByRole('radio', { name: 'Pause' });
  await pause.click();
  await expect(pause).toHaveAttribute('aria-checked', 'true');
  const clock = page.getByText(/Jour \d+ · \d\d:\d\d/);
  const frozen = await clock.textContent();
  await page.waitForTimeout(2000);
  await expect(clock).toHaveText(frozen ?? '');
});

test('l’heure de départ est 06:00', async ({ page }) => {
  await page.clock.install();
  await page.goto('/carte');
  await page.getByRole('radio', { name: 'Pause' }).click();
  await expect(page.getByText(/Jour 1 · 06:0\d/)).toBeVisible();
});

test('sans demande, la tuile Voyageurs affiche un tiret', async ({ page }) => {
  await page.route('**/communes.json', (route) => route.fulfill({ status: 404 }));
  await page.goto('/carte');
  const tile = page.locator('.tile', { hasText: 'Voyageurs par jour' });
  await expect(tile).toContainText('—');
});
