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

test('à ×1, l’heure avance', async ({ page }) => {
  await page.goto('/carte');
  // Au chargement l'horloge est à 06:00 ou vient de passer à 06:01.
  await expect(page.getByText(/Jour 1 · 06:0[0-9]/)).toBeVisible();
  const clock = page.getByText(/Jour \d+ · \d\d:\d\d/);
  const start = await clock.textContent();
  // 2 s réelles valent 2 min de jeu à ×1.
  await expect(clock).not.toHaveText(start ?? '', { timeout: 5000 });
});

test('sans communes.json, la demande est indisponible une fois une ligne créée', async ({
  page,
}) => {
  await page.route('**/communes.json', (route) => route.fulfill({ status: 404 }));
  await page.goto('/carte');
  const canvas = page.locator('canvas.maplibregl-canvas');
  await expect(canvas).toBeVisible();
  await page.waitForTimeout(800);
  const box = await canvas.boundingBox();
  if (!box) throw new Error('carte absente');
  const at = (fx: number, fy: number): [number, number] => [
    box.x + box.width * fx,
    box.y + box.height * fy,
  ];
  await page.keyboard.press('t');
  for (const [fx, fy] of [
    [0.45, 0.4],
    [0.6, 0.45],
    [0.65, 0.65],
  ] as const) {
    await page.mouse.click(...at(fx, fy));
  }
  await page.keyboard.press('Enter');
  await page.keyboard.press('v');
  const inspector = page.getByRole('complementary', { name: 'Inspecteur' });
  for (const [fx, fy] of [
    [0.45, 0.4],
    [0.65, 0.65],
  ] as const) {
    await expect(async () => {
      await page.mouse.click(...at(fx, fy));
      await expect(inspector.getByRole('heading', { name: 'Point de passage' })).toBeVisible({
        timeout: 500,
      });
    }).toPass();
    await inspector.getByLabel('Gare voyageurs').check();
  }
  await page.keyboard.press('Escape');
  await page.keyboard.press('l');
  await page.mouse.click(...at(0.45, 0.4));
  await page.mouse.click(...at(0.65, 0.65));
  await page.keyboard.press('Enter');

  const tile = page.locator('.tile', { hasText: 'Voyageurs par jour' });
  await expect(tile).toContainText('—');
  await expect(page.getByRole('meter', { name: 'Part du train' })).toHaveAttribute(
    'aria-valuetext',
    'Demande indisponible',
  );
});

test('sans ligne, la demande n’est pas encore calculée', async ({ page }) => {
  await page.goto('/carte');
  await expect(page.getByRole('meter', { name: 'Part du train' })).toHaveAttribute(
    'aria-valuetext',
    'Pas encore de demande calculée',
  );
});
