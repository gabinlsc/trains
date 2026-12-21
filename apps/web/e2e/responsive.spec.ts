import { expect, test } from '@playwright/test';

test('à 1024 × 768, le panneau et les objectifs sont fermés puis s’ouvrent', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/carte');
  await expect(page.locator('canvas.maplibregl-canvas')).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Construire' })).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Objectifs' })).toBeHidden();

  await page.getByRole('button', { name: 'Ouvrir le panneau' }).click();
  await expect(page.getByRole('tab', { name: 'Construire' })).toBeVisible();
  await page.getByRole('button', { name: 'Replier le panneau' }).click();
  await expect(page.getByRole('tab', { name: 'Construire' })).toBeHidden();

  await page.getByRole('button', { name: 'Objectifs' }).click();
  await expect(page.getByRole('heading', { name: 'Objectifs' })).toBeVisible();
});

test('à 1024 × 768, le bandeau tient dans la largeur', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/carte');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  await expect(page.getByRole('meter')).toBeVisible();
});

test('à 390 × 844, le tracé est masqué et la carte visible', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/carte');
  await expect(page.locator('canvas.maplibregl-canvas')).toBeVisible();
  await expect(page.getByRole('meter')).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: 'Ouvrir le panneau' }).click();
  await expect(page.getByText('Le tracé se fait sur un écran plus large')).toBeVisible();
  await expect(page.getByRole('button', { name: /Voie \(1, T\)/ })).toHaveCount(0);
});

test('à 390 × 844, les raccourcis de tracé ne changent pas d’outil', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/carte');
  await expect(page.locator('canvas.maplibregl-canvas')).toBeVisible();
  await page.keyboard.press('1');
  await page.getByRole('button', { name: 'Ouvrir le panneau' }).click();
  await expect(page.getByText('Le tracé se fait sur un écran plus large')).toBeVisible();
});
