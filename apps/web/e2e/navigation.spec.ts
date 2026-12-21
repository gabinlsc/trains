import { expect, test, type Page } from '@playwright/test';

/** Échoue sur toute erreur JavaScript non interceptée. */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

test('l’accueil présente le jeu et mène à la carte', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/');
  await expect(page).toHaveTitle('Rails de France');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Bâtis le rail de demain.' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: /Carrière/ })).toBeDisabled();
  await expect(page.getByText('Bientôt', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Ouvrir la carte' }).click();
  await expect(page).toHaveURL(/\/carte$/);
  await expect(page).toHaveTitle('Carte · Rails de France');
  expect(errors).toEqual([]);
});

test('la carte s’affiche avec ses contrôles et ses attributions', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/carte');
  await expect(page.getByRole('region', { name: 'Carte de la France' })).toBeVisible();
  await expect(page.locator('canvas.maplibregl-canvas')).toBeVisible();
  await expect(page.getByRole('button', { name: /zoom/i }).first()).toBeVisible();
  await expect(page.locator('.maplibregl-ctrl-attrib')).toContainText(
    'contributeurs OpenStreetMap',
  );
  expect(errors).toEqual([]);
});

test('sans fond de carte, un message explique la situation', async ({ page }) => {
  await page.goto('/carte');
  await expect(page.getByText('Fond de carte indisponible')).toBeVisible();
});

test('le thème se bascule et reste mémorisé', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/carte');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Passer au thème sombre' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Passer au thème clair' })).toBeVisible();
});

test('une adresse inconnue affiche une page dédiée', async ({ page }) => {
  await page.goto('/ligne/inexistante');
  await expect(page.getByRole('heading', { name: 'Page introuvable' })).toBeVisible();
  await page.getByRole('link', { name: 'Retour à l’accueil' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('les boutons précédent et suivant du navigateur fonctionnent', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Ouvrir la carte' }).click();
  await expect(page).toHaveURL(/\/carte$/);
  await page.goBack();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Bâtis le rail de demain.' }),
  ).toBeVisible();
});

test('le catalogue du matériel roulant présente chaque famille', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/');
  await page.getByRole('link', { name: 'Matériel roulant' }).click();
  await expect(page).toHaveURL(/\/materiel$/);
  await expect(page).toHaveTitle('Matériel roulant · Rails de France');
  for (const name of ['Grande vitesse', 'Intercités', 'Régional', 'Périurbain', 'Fret']) {
    await expect(page.getByRole('heading', { level: 2, name })).toBeVisible();
  }
  const card = page
    .getByRole('listitem')
    .filter({ hasText: 'Rame à grande vitesse à deux niveaux' });
  await expect(card).toContainText('320 km/h');
  await expect(card).toContainText('Signalisation en cabine requise');
  await page.getByRole('link', { name: 'Carte' }).click();
  await expect(page).toHaveURL(/\/carte$/);
  expect(errors).toEqual([]);
});

test('l’accueil propose de reprendre la partie enregistrée', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'Reprendre' })).toHaveCount(0);
  await page.goto('/carte');
  await expect(page.locator('canvas.maplibregl-canvas')).toBeVisible();
  await page.waitForTimeout(800);
  await page.getByRole('tab', { name: 'Partie' }).click();
  await page.getByLabel('Nom de la partie').fill('Transversale');
  await page.getByLabel('Nom de la partie').press('Enter');
  const box = await page.locator('canvas.maplibregl-canvas').boundingBox();
  if (!box) throw new Error('carte absente');
  await page.keyboard.press('t');
  for (const [fx, fy] of [
    [0.45, 0.4],
    [0.6, 0.45],
  ] as const) {
    await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy);
  }
  await page.keyboard.press('Enter');
  // Le raccourci d'outil a rouvert l'onglet Construire : retour à l'onglet Partie.
  await page.getByRole('tab', { name: 'Partie' }).click();
  await expect(page.getByText('Enregistré dans ce navigateur')).toBeVisible();
  await page.getByRole('link', { name: 'Rails de France' }).click();
  const resume = page.getByRole('region', { name: 'Reprendre' });
  await expect(resume).toContainText('Transversale');
  await resume.getByRole('link', { name: 'Reprendre la partie' }).click();
  await expect(page).toHaveURL(/\/carte$/);
});

test('« ? » ouvre l’aide des raccourcis et Échap la ferme', async ({ page }) => {
  await page.goto('/carte');
  await expect(page.locator('canvas.maplibregl-canvas')).toBeVisible();
  await page.keyboard.press('?');
  const dialog = page.getByRole('dialog', { name: 'Raccourcis clavier' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Démolir');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('sous une boîte de dialogue, les raccourcis de l’éditeur sont inactifs', async ({ page }) => {
  await page.goto('/carte');
  await expect(page.locator('canvas.maplibregl-canvas')).toBeVisible();
  await page.keyboard.press('l');
  const lineTool = page.getByRole('button', { name: 'Ligne (L)' });
  await expect(lineTool).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('?');
  const dialog = page.getByRole('dialog', { name: 'Raccourcis clavier' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('d');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(lineTool).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Démolir (D)' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
});
