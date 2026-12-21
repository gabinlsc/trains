import { expect, test, type Page } from '@playwright/test';

async function openMap(page: Page): Promise<void> {
  await page.goto('/carte');
  await expect(page.locator('canvas.maplibregl-canvas')).toBeVisible();
  await page.waitForTimeout(800);
}

test('l’onglet Gares explique l’absence de gare sur une carte neuve', async ({ page }) => {
  await openMap(page);
  await page.getByRole('tab', { name: 'Gares' }).click();
  await expect(page.getByText('Aucune gare : place une gare avec l’outil Gare (2)')).toBeVisible();
});

test('l’onglet Gares liste les deux gares créées', async ({ page }) => {
  await openMap(page);
  const canvas = page.locator('canvas.maplibregl-canvas');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('carte absente');
  await page.keyboard.press('t');
  for (const [fx, fy] of [
    [0.45, 0.4],
    [0.6, 0.45],
    [0.65, 0.65],
  ] as const) {
    await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy);
  }
  await page.keyboard.press('Enter');
  await page.getByRole('tab', { name: 'Gares' }).click();
  const table = page.getByRole('table', { name: 'Gares' });
  await page.keyboard.press('2');
  for (const [fx, fy] of [
    [0.525, 0.425],
    [0.625, 0.55],
  ] as const) {
    const before = await table
      .getByRole('row')
      .count()
      .catch(() => 0);
    await expect(async () => {
      await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy);
      await expect(table.getByRole('row')).toHaveCount(before === 0 ? 2 : before + 1, {
        timeout: 500,
      });
    }).toPass();
  }
  // En-tête + deux gares.
  await expect(table.getByRole('row')).toHaveCount(3);
});
