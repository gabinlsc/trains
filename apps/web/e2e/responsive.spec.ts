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

test('les objectifs fermés à 1024 px se rouvrent après élargissement à 1440 px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/carte');
  await expect(page.locator('canvas.maplibregl-canvas')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Objectifs' })).toBeHidden();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole('button', { name: 'Objectifs' }).click();
  await expect(page.getByRole('heading', { name: 'Objectifs' })).toBeVisible();
});

test('à 1024 px, le bouton Objectifs reste accessible panneau ouvert', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/carte');
  await page.getByRole('button', { name: 'Ouvrir le panneau' }).click();
  await page.getByRole('button', { name: 'Objectifs' }).click();
  await expect(page.getByRole('heading', { name: 'Objectifs' })).toBeVisible();
});

test('à 390 × 844, la carte est en consultation seule : aucune modification', async ({ page }) => {
  await page.goto('/carte');
  const canvas = page.locator('canvas.maplibregl-canvas');
  await expect(canvas).toBeVisible();
  await page.waitForTimeout(800);
  const box = await canvas.boundingBox();
  if (!box) throw new Error('carte absente');
  // Un tronçon tracé et sélectionné sur grand écran.
  await page.keyboard.press('t');
  for (const [fx, fy] of [
    [0.45, 0.4],
    [0.6, 0.45],
  ] as const) {
    await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy);
  }
  await page.keyboard.press('Enter');
  await page.keyboard.press('v');
  await expect(async () => {
    await page.mouse.click(box.x + box.width * 0.525, box.y + box.height * 0.425);
    await expect(page.getByRole('heading', { name: 'Tronçon' })).toBeVisible({ timeout: 500 });
  }).toPass();

  // Le panneau, ouvert sur grand écran, devient un tiroir bas.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Fermer les objectifs' }).click();
  await expect(page.getByText('Le tracé se fait sur un écran plus large')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Tronçon' })).toHaveCount(0);

  const small = await canvas.boundingBox();
  if (!small) throw new Error('carte absente');
  await page.keyboard.press('1');
  await page.keyboard.press('t');
  await page.keyboard.press('d');
  await page.mouse.click(small.x + small.width * 0.4, small.y + small.height * 0.1);
  await page.mouse.click(small.x + small.width * 0.6, small.y + small.height * 0.15);
  await page.keyboard.press('Enter');
  await page.keyboard.press('Delete');
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+y');

  await page.getByRole('tab', { name: 'Partie' }).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exporter la sauvegarde (JSON)' }).click(),
  ]);
  const { readFile } = await import('node:fs/promises');
  const save = JSON.parse(await readFile(await download.path(), 'utf8')) as {
    network: { segments: object };
  };
  expect(Object.keys(save.network.segments)).toHaveLength(1);
  await expect(page.getByRole('button', { name: 'Annuler (Ctrl+Z)' })).toBeEnabled();
});
