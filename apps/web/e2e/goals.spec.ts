import { expect, test } from '@playwright/test';

test('les objectifs s’affichent à 0 / 6 puis se masquent pour de bon', async ({ page }) => {
  await page.goto('/carte');
  const goals = page.getByRole('region', { name: 'Objectifs' });
  await expect(goals).toBeVisible();
  await expect(goals.getByText('0 / 6')).toBeVisible();
  await expect(goals.getByText('Poser 5 km de voie')).toBeVisible();

  await goals.getByRole('button', { name: 'Masquer les objectifs' }).click();
  await expect(goals).toBeHidden();
  await page.reload();
  await expect(page.locator('canvas.maplibregl-canvas')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Objectifs' })).toBeHidden();
});

test('ouvrir les statistiques coche l’étape et elle le reste', async ({ page }) => {
  await page.goto('/carte');
  const goals = page.getByRole('region', { name: 'Objectifs' });
  await expect(goals.getByText('0 / 6')).toBeVisible();
  await page.keyboard.press('b');
  await expect(goals.getByText('1 / 6')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('region', { name: 'Objectifs' }).getByText('1 / 6')).toBeVisible();
});
