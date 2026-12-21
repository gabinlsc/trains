import { expect, test, type Page } from '@playwright/test';

async function openMap(page: Page): Promise<void> {
  await page.goto('/carte');
  await expect(page.locator('canvas.maplibregl-canvas')).toBeVisible();
  // Laisse au style le temps de se charger (couches de l'éditeur installées).
  await page.waitForTimeout(800);
}

async function drawLine(page: Page): Promise<void> {
  const canvas = page.locator('canvas.maplibregl-canvas');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('carte absente');
  await page.keyboard.press('t');
  await expect(page.getByRole('button', { name: 'Voie (1, T)' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  for (const [fx, fy] of [
    [0.45, 0.4],
    [0.6, 0.45],
    [0.65, 0.65],
  ] as const) {
    await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy);
  }
  await page.keyboard.press('Enter');
}

test('tracer une voie puis l’annuler et la rétablir au clavier', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openMap(page);
  const undo = page.getByRole('button', { name: 'Annuler (Ctrl+Z)' });
  const redo = page.getByRole('button', { name: 'Rétablir (Ctrl+Maj+Z)' });
  await expect(undo).toBeDisabled();
  await drawLine(page);
  await expect(undo).toBeEnabled();
  await expect(undo).toHaveAttribute('title', 'Annuler : Tracer un tronçon');
  await page.keyboard.press('Control+z');
  await expect(undo).toBeDisabled();
  await expect(redo).toBeEnabled();
  await page.keyboard.press('Control+Shift+z');
  await expect(undo).toBeEnabled();
  expect(errors).toEqual([]);
});

test('Échap abandonne un tracé en cours sans rien créer', async ({ page }) => {
  await openMap(page);
  const canvas = page.locator('canvas.maplibregl-canvas');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('carte absente');
  await page.keyboard.press('t');
  await page.mouse.click(box.x + box.width * 0.4, box.y + box.height * 0.4);
  await page.mouse.click(box.x + box.width * 0.6, box.y + box.height * 0.5);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Annuler (Ctrl+Z)' })).toBeDisabled();
});

test('le tronçon tracé est sélectionné et se supprime', async ({ page }) => {
  await openMap(page);
  await drawLine(page);
  const del = page.getByRole('button', { name: 'Supprimer la sélection (Suppr)' });
  await expect(del).toBeEnabled();
  await page.keyboard.press('v');
  await page.keyboard.press('Delete');
  await expect(del).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Annuler (Ctrl+Z)' })).toHaveAttribute(
    'title',
    'Annuler : Supprimer',
  );
});

test('le panneau de tracé indique le rayon minimal de la vitesse choisie', async ({ page }) => {
  await openMap(page);
  await page.getByRole('button', { name: 'Voie (1, T)' }).click();
  await expect(page.getByText('Rayon minimal : 1 000 m')).toBeVisible();
  await page.getByLabel('Vitesse de conception').selectOption('320');
  await expect(page.getByText('Rayon minimal : 7 000 m')).toBeVisible();
});

test('le profil en long s’ouvre sur le tronçon sélectionné, ou explique son absence', async ({
  page,
}) => {
  await openMap(page);
  const drawer = page.getByRole('region', { name: 'Profil en long' });
  await expect(drawer).toContainText('Sélectionnez un tronçon');
  await drawLine(page);
  // Sans serveur d'altitude (cas de l'intégration continue), le message est explicite.
  await expect(drawer).toContainText('Profil indisponible');
  await page.getByRole('button', { name: 'Masquer le profil en long' }).click();
  await expect(drawer.getByText('Profil indisponible')).toBeHidden();
});

test('l’inspecteur modifie le tronçon sélectionné', async ({ page }) => {
  await openMap(page);
  await drawLine(page);
  const inspector = page.getByRole('complementary', { name: 'Inspecteur' });
  await expect(inspector.getByRole('heading', { name: 'Tronçon' })).toBeVisible();
  await expect(
    inspector.getByText(/Coût estimé hors ouvrages d’art : [\d\s,]+ (M|Md)€/),
  ).toBeVisible();
  await inspector.getByLabel('Voies').selectOption({ label: 'Voie unique' });
  await expect(page.getByRole('button', { name: 'Annuler (Ctrl+Z)' })).toHaveAttribute(
    'title',
    'Annuler : Modifier le tronçon',
  );
});

test('aboutir sur un tronçon crée une bifurcation, qui peut devenir une gare', async ({ page }) => {
  await openMap(page);
  await drawLine(page);
  const box = await page.locator('canvas.maplibregl-canvas').boundingBox();
  if (!box) throw new Error('carte absente');
  const at = (fx: number, fy: number): [number, number] => [
    box.x + box.width * fx,
    box.y + box.height * fy,
  ];
  // Milieu du premier alignement, puis un point au sud.
  await page.mouse.click(...at(0.525, 0.425));
  await page.mouse.click(...at(0.5, 0.7));
  await page.keyboard.press('Enter');
  await page.keyboard.press('v');
  const inspector = page.getByRole('complementary', { name: 'Inspecteur' });
  // Le nœud n'est cliquable qu'une fois la carte redessinée : on réessaie.
  await expect(async () => {
    await page.mouse.click(...at(0.525, 0.425));
    await expect(inspector.getByRole('heading', { name: 'Bifurcation' })).toBeVisible({
      timeout: 500,
    });
  }).toPass();
  await expect(inspector.getByText('3 tronçon(s) raccordé(s)')).toBeVisible();
  await inspector.getByLabel('Saut-de-mouton (croisement dénivelé)').check();
  await inspector.getByLabel('Gare voyageurs').check();
  await expect(inspector.getByRole('heading', { name: 'Gare' })).toBeVisible();
  await inspector.getByLabel('Type').selectOption({ label: 'Gare TGV' });
  await expect(inspector.getByLabel('Quais')).toHaveValue('6');
  await expect(inspector.getByText('Coût estimé : 70 M€')).toBeVisible();
  await inspector.getByLabel('Nom').fill('Bifurcation Nord');
  await expect(inspector.getByLabel('Nom')).toHaveValue('Bifurcation Nord');
});

test('créer une ligne commerciale entre deux gares et choisir son matériel', async ({ page }) => {
  await openMap(page);
  await drawLine(page);
  const box = await page.locator('canvas.maplibregl-canvas').boundingBox();
  if (!box) throw new Error('carte absente');
  const at = (fx: number, fy: number): [number, number] => [
    box.x + box.width * fx,
    box.y + box.height * fy,
  ];
  const inspector = page.getByRole('complementary', { name: 'Inspecteur' });
  await page.keyboard.press('v');
  // Les deux extrémités du tracé deviennent des gares.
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
  await expect(page.getByText('0 gare(s) choisie(s)')).toBeVisible();
  await page.mouse.click(...at(0.45, 0.4));
  await page.mouse.click(...at(0.65, 0.65));
  await expect(page.getByText('2 gare(s) choisie(s)')).toBeVisible();
  await page.keyboard.press('Enter');

  const panel = page.getByRole('region', { name: 'Lignes' });
  await expect(panel.getByRole('button', { name: /L1/ })).toHaveAttribute('aria-pressed', 'true');
  const settings = panel.getByRole('group', { name: 'Réglages de la ligne L1' });
  await expect(settings).toContainText('départs par jour et par sens');
  await settings.getByLabel('Matériel').selectOption({ label: 'Autorail thermique' });
  await settings.getByLabel('Cadence').selectOption({ label: 'toutes les 30 min' });
  await expect(settings).toContainText('33 départs par jour et par sens');
  await expect(settings).toContainText(/Temps de parcours : \d+ (min|h)/);
  await expect(settings).toContainText(/Parc : \d+ rame\(s\)/);
  await expect(settings.getByRole('list', { name: 'Horaire du premier train' })).toContainText(
    '06:00',
  );
  // La demande est calculée dans un worker à partir des communes publiées.
  await expect(settings).toContainText(/Fréquentation : [\d\s]+ voyageurs par jour/);
  await expect(page.getByRole('button', { name: 'Annuler (Ctrl+Z)' })).toHaveAttribute(
    'title',
    'Annuler : Modifier la ligne',
  );
  await settings.getByRole('button', { name: 'Supprimer la ligne' }).click();
  await expect(panel.getByText('Aucune ligne pour l’instant')).toBeVisible();
  await expect(panel.getByRole('button', { name: /L1/ })).toHaveCount(0);
});

test('l’onglet Lignes d’une carte neuve explique comment créer une ligne', async ({ page }) => {
  await openMap(page);
  await page.getByRole('tab', { name: 'Lignes' }).click();
  const panel = page.getByRole('region', { name: 'Lignes' });
  await expect(panel.getByText('Aucune ligne pour l’instant')).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Nouvelle ligne (L)' })).toBeVisible();
});

test('les statistiques s’ouvrent au clavier et présentent les indicateurs', async ({ page }) => {
  await openMap(page);
  await drawLine(page);
  await page.keyboard.press('b');
  const stats = page.getByRole('region', { name: 'Statistiques' });
  await expect(stats.getByRole('heading', { name: 'Voyageurs' })).toBeVisible();
  await expect(stats).toContainText(/Réseau\s*[\d,]+ km/);
  await stats.getByLabel('Carte de chaleur des montées en gare').check();
  await expect(stats.getByLabel('Carte de chaleur des montées en gare')).toBeChecked();
});

test('taper dans le champ Nom ne change ni l’outil ni l’onglet', async ({ page }) => {
  await openMap(page);
  await drawLine(page);
  const box = await page.locator('canvas.maplibregl-canvas').boundingBox();
  if (!box) throw new Error('carte absente');
  await page.keyboard.press('2');
  const gare = page.getByRole('button', { name: 'Gare (2)' });
  await expect(gare).toHaveAttribute('aria-pressed', 'true');
  const inspector = page.getByRole('complementary', { name: 'Inspecteur' });
  await expect(async () => {
    await page.mouse.click(box.x + box.width * 0.525, box.y + box.height * 0.425);
    await expect(inspector.getByRole('heading', { name: 'Gare' })).toBeVisible({ timeout: 500 });
  }).toPass();
  await inspector.getByLabel('Nom').click();
  await page.keyboard.type('1d3?b');
  await expect(inspector.getByLabel('Nom')).toHaveValue('1d3?b');
  await expect(gare).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('tab', { name: 'Construire' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

test('panneau replié, B ouvre l’onglet Statistiques', async ({ page }) => {
  await openMap(page);
  await page.getByRole('button', { name: 'Replier le panneau' }).click();
  await expect(page.getByRole('tab', { name: 'Statistiques' })).toHaveCount(0);
  await page.keyboard.press('b');
  await expect(page.getByRole('tab', { name: 'Statistiques' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.getByRole('region', { name: 'Statistiques' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Replier le panneau' })).toBeVisible();
});

test('l’outil Gare transforme un point d’une voie, l’outil Démolir le supprime', async ({
  page,
}) => {
  await openMap(page);
  await drawLine(page);
  const box = await page.locator('canvas.maplibregl-canvas').boundingBox();
  if (!box) throw new Error('carte absente');
  const inspector = page.getByRole('complementary', { name: 'Inspecteur' });
  await page.getByRole('button', { name: 'Gare (2)' }).click();
  await expect(async () => {
    await page.mouse.click(box.x + box.width * 0.525, box.y + box.height * 0.425);
    await expect(inspector.getByRole('heading', { name: 'Gare' })).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(page.getByRole('button', { name: 'Annuler (Ctrl+Z)' })).toHaveAttribute(
    'title',
    'Annuler : Placer une gare',
  );
  await page.keyboard.press('d');
  await expect(page.getByRole('button', { name: 'Démolir (D)' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.mouse.click(box.x + box.width * 0.45, box.y + box.height * 0.4);
  await expect(page.getByRole('button', { name: 'Annuler (Ctrl+Z)' })).toHaveAttribute(
    'title',
    'Annuler : Démolir',
  );
});

test('le tracé en cours survit à la touche T et se termine en un tronçon', async ({ page }) => {
  await openMap(page);
  const box = await page.locator('canvas.maplibregl-canvas').boundingBox();
  if (!box) throw new Error('carte absente');
  const at = (fx: number, fy: number): [number, number] => [
    box.x + box.width * fx,
    box.y + box.height * fy,
  ];
  await page.keyboard.press('t');
  await page.mouse.click(...at(0.4, 0.4));
  await page.mouse.click(...at(0.5, 0.45));
  await page.keyboard.press('t');
  await page.mouse.click(...at(0.6, 0.6));
  await page.keyboard.press('Enter');
  // Avec le brouillon perdu, il ne resterait qu'un point : aucun tronçon.
  await expect(page.getByRole('button', { name: 'Annuler (Ctrl+Z)' })).toHaveAttribute(
    'title',
    'Annuler : Tracer un tronçon',
  );
});

test('depuis l’onglet Lignes, un clic sur un tronçon montre l’inspecteur', async ({ page }) => {
  await openMap(page);
  await drawLine(page);
  await page.keyboard.press('v');
  await page.getByRole('tab', { name: 'Lignes' }).click();
  await page.getByRole('button', { name: 'Replier le panneau' }).click();
  // Le panneau replié agrandit la carte : les positions se mesurent après coup.
  await page.waitForTimeout(300);
  const box = await page.locator('canvas.maplibregl-canvas').boundingBox();
  if (!box) throw new Error('carte absente');
  await page.mouse.click(box.x + box.width * 0.2, box.y + box.height * 0.2);
  const inspector = page.getByRole('complementary', { name: 'Inspecteur' });
  await expect(inspector).toHaveCount(0);
  await expect(async () => {
    await page.mouse.click(box.x + box.width * 0.525, box.y + box.height * 0.425);
    await expect(inspector.getByRole('heading', { name: 'Tronçon' })).toBeVisible({
      timeout: 500,
    });
  }).toPass();
  await expect(page.getByRole('tab', { name: 'Construire' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

test('un refus d’édition s’affiche en notification, panneau replié', async ({ page }) => {
  await openMap(page);
  await drawLine(page);
  const canvas = page.locator('canvas.maplibregl-canvas');
  const before = await canvas.boundingBox();
  await page.keyboard.press('l');
  await page.getByRole('button', { name: 'Replier le panneau' }).click();
  await page.waitForTimeout(300);
  const box = await canvas.boundingBox();
  if (!before || !box) throw new Error('carte absente');
  // La carte garde son centre : le premier point tracé se décale avec lui.
  const shift = box.x + box.width / 2 - (before.x + before.width / 2);
  const notifications = page.getByRole('status', { name: 'Notifications' });
  await expect(async () => {
    await page.mouse.click(before.x + before.width * 0.45 + shift, before.y + before.height * 0.4);
    await expect(notifications).toContainText('une ligne ne s’arrête qu’en gare', {
      timeout: 500,
    });
  }).toPass();
});

test('un stockage local indisponible est signalé par une notification', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', { value: undefined });
  });
  await openMap(page);
  await expect(page.getByRole('status', { name: 'Notifications' })).toContainText(
    'Stockage local indisponible',
  );
});
