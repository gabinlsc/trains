import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const THEMES = ['light', 'dark'] as const;
const ROUTES = ['/', '/carte'] as const;

for (const route of ROUTES) {
  for (const theme of THEMES) {
    test(`axe : aucune violation grave sur ${route} (thème ${theme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto(route);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      if (route === '/carte') await expect(page.getByText(/Jour 1/)).toBeVisible();
      const results = await new AxeBuilder({ page }).analyze();
      const serious = results.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );
      expect(
        serious.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target.join(' ')) })),
      ).toEqual([]);
    });
  }
}

test('axe : volets ouverts à 1024 × 768 (thème sombre)', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/carte');
  await page.getByRole('button', { name: 'Objectifs' }).click();
  await page.getByRole('button', { name: 'Ouvrir le panneau' }).click();
  await expect(page.getByRole('heading', { name: 'Objectifs' })).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  expect(serious.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target.join(' ')) }))).toEqual(
    [],
  );
});
