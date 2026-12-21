import {
  addLine,
  addNode,
  addSegment,
  createSave,
  EMPTY_NETWORK,
  serializeSave,
} from '@trains/shared';
import { expect, test, type Page } from '@playwright/test';

const station = { type: 'gare' as const, platforms: 2, terminus: false };
const spec = {
  tracks: 2 as const,
  gauge: 'standard' as const,
  electrification: 'ac25k' as const,
  signalling: 'bal' as const,
  designSpeedKmh: 160,
};

function saveWithLine(): string {
  let n = EMPTY_NETWORK;
  n = addNode(n, [2, 47], { id: 'n_aaaaaa', station }).network;
  n = addNode(n, [2.4, 47], { id: 'n_bbbbbb', station }).network;
  n = addSegment(n, 'n_aaaaaa', 'n_bbbbbb', { id: 's_aaaaaa', spec }).network;
  n = addLine(
    n,
    {
      name: 'Test',
      code: 'T1',
      color: '#0072ce',
      stock: 'regional-electrique',
      stops: ['n_aaaaaa', 'n_bbbbbb'],
      headwayMin: 10,
      firstDepartureMin: 0,
      lastDepartureMin: 1430,
    },
    { id: 'l_aaaaaa' },
  ).network;
  return serializeSave(createSave('Trains', n));
}

async function importLine(page: Page): Promise<void> {
  await page.goto('/carte');
  await expect(page.locator('canvas.maplibregl-canvas')).toBeVisible();
  await page.getByRole('tab', { name: 'Partie' }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Importer une sauvegarde' }).click();
  await (
    await chooser
  ).setFiles({
    name: 'trains.json',
    mimeType: 'application/json',
    buffer: Buffer.from(saveWithLine()),
  });
}

test('les trains avancent avec le temps de jeu', async ({ page }) => {
  await importLine(page);
  const map = page.locator('.map[data-trains]');
  await expect(map).not.toHaveAttribute('data-trains', '');
  await page.getByRole('radio', { name: 'Vitesse ×16' }).click();
  const first = await map.getAttribute('data-trains');
  await expect(async () => {
    expect(await map.getAttribute('data-trains')).not.toBe(first);
  }).toPass({ timeout: 5000 });
});

test('avec mouvement réduit, les trains restent immobiles', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await importLine(page);
  const map = page.locator('.map[data-trains]');
  await expect(map).not.toHaveAttribute('data-trains', '');
  const first = await map.getAttribute('data-trains');
  await page.waitForTimeout(1000);
  expect(await map.getAttribute('data-trains')).toBe(first);
});

test('sans ligne, aucun train', async ({ page }) => {
  await page.goto('/carte');
  await expect(page.locator('canvas.maplibregl-canvas')).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page.locator('.map[data-trains]')).toHaveAttribute('data-trains', '');
});
