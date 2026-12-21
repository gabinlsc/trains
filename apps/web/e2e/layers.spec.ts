import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/carte');
});

const chip = (page: Page, name: string) =>
  page.getByRole('region', { name: 'Calques' }).getByRole('button', { name });

test('la barre propose les puces ; demande active, communes et relief non', async ({ page }) => {
  await expect(chip(page, 'Demande')).toHaveAttribute('aria-pressed', 'true');
  await expect(chip(page, 'Communes')).toHaveAttribute('aria-pressed', 'false');
  await expect(chip(page, 'Réseau réel')).toHaveAttribute('aria-pressed', 'false');
  await expect(chip(page, 'Relief')).toHaveAttribute('aria-pressed', 'false');
  await expect(chip(page, 'Montées en gare')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('list', { name: 'Légende de la demande' })).toContainText(
    'prend le train',
  );
});

test('les données publiées se chargent par leur version', async ({ page }) => {
  const request = page.waitForRequest((r) =>
    r.url().endsWith('/data/2026.01.1/lignes-rfn.geojson'),
  );
  await page.reload();
  await request;
  await expect(page.getByText('données indisponibles')).toHaveCount(0);
});

test('un calque sans données le signale sans bloquer la carte', async ({ page }) => {
  await chip(page, 'Réseau réel').click();
  await expect(chip(page, 'Réseau réel')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('données indisponibles')).toBeVisible();
  await expect(page.locator('canvas.maplibregl-canvas')).toBeVisible();
});

test('les choix de calques sont mémorisés', async ({ page }) => {
  await chip(page, 'Limites').click();
  await chip(page, 'Demande').click();
  await page.reload();
  await expect(chip(page, 'Limites')).toHaveAttribute('aria-pressed', 'true');
  await expect(chip(page, 'Demande')).toHaveAttribute('aria-pressed', 'false');
});

test('la puce Montées en gare se règle au clavier', async ({ page }) => {
  const heat = chip(page, 'Montées en gare');
  await heat.focus();
  await page.keyboard.press('Enter');
  await expect(heat).toHaveAttribute('aria-pressed', 'true');
});

test('les attributions des données sont affichées en permanence', async ({ page }) => {
  const attrib = page.locator('.maplibregl-ctrl-attrib');
  await expect(attrib).toContainText('SNCF Réseau');
  await expect(attrib).toContainText('INSEE');
  await expect(attrib).toContainText('Parcs nationaux de France');
});

test('le relief absent de la génération est signalé sans erreur', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await chip(page, 'Relief').click();
  await expect(page.getByText('données indisponibles')).toBeVisible();
  expect(errors).toEqual([]);
});
