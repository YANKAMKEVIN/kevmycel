import { expect, type Page, test } from '@playwright/test';

/**
 * Captures de référence : chaque écran est comparé à une image enregistrée dans
 * e2e/captures.spec.ts-snapshots (tolérance 1 % des pixels). L’horloge du navigateur est figée
 * (même graine de partie, mêmes nombres, aucune animation) et la scène animée en canvas est
 * masquée : seule l’interface est comparée. Après un changement visuel voulu :
 *   PORT=5555 npx playwright test e2e/captures.spec.ts --update-snapshots
 */
const DEBUT = new Date('2026-11-28T20:00:00Z').getTime();

async function capture(page: Page, nom: string): Promise<void> {
  // Souris hors de l’interface : aucun survol ne change la capture.
  await page.mouse.move(0, 0);
  await expect.soft(page).toHaveScreenshot(`${nom}.png`, {
    mask: [page.locator('canvas')],
    animations: 'disabled',
    caret: 'hide',
    maxDiffPixelRatio: 0.01,
  });
}

async function onglet(page: Page, nom: string): Promise<void> {
  await page.locator(`[data-onglet=${nom}]`).click();
  await page.clock.runFor(400);
}

async function bot(page: Page, heures: number): Promise<void> {
  await page.evaluate((h) => window.__kevmycel.bot(h), heures);
  await page.clock.runFor(400);
}

test('captures de référence des écrans, du titre à la fin', async ({ page }) => {
  test.setTimeout(240_000);
  // Horloge figée avant même le chargement : aucune image ne tourne au rythme réel.
  await page.clock.install({ time: DEBUT });
  await page.clock.pauseAt(DEBUT + 1000);
  await page.goto('/?test');
  // Écran titre : le nom du jeu et le bouton recouvrent la scène. Un masque posé sur le canvas les cacherait ;
  // on rend donc la scène invisible le temps de cette capture, pour comparer le titre lui-même.
  const sansScene = await page.addStyleTag({ content: 'canvas { visibility: hidden !important; }' });
  await page.mouse.move(0, 0);
  await expect.soft(page).toHaveScreenshot('01-titre.png', { animations: 'disabled', caret: 'hide', maxDiffPixelRatio: 0.01 });
  await sansScene.evaluate((el) => (el as Element).remove());
  await page.getByTestId('entrer').click();
  await page.clock.runFor(800);
  await expect(page.locator('.titre')).toHaveCount(0);
  // Pas de clic sur le champignon : sa position dépend du moment où la scène se dimensionne.
  await page.getByTestId('acheter-0').click();
  await page.clock.runFor(400);
  await capture(page, '02-debut');
  await bot(page, 0.25);
  await capture(page, '03-reseau');
  await bot(page, 1.6);
  await onglet(page, 'spores');
  await capture(page, '04-spores');
  await bot(page, 5);
  await onglet(page, 'floraison');
  await capture(page, '05-floraison');
  await onglet(page, 'epreuves');
  await capture(page, '06-epreuves');
  await bot(page, 8);
  await onglet(page, 'renouveau');
  await capture(page, '07-renouveau');
  await bot(page, 40);
  const fin = page.getByRole('dialog', { name: 'L’Arbre-Monde s’éveille' });
  await expect(fin).toBeVisible();
  // La fenêtre de fin recouvre la scène : on la capture seule plutôt que sous le masque du canvas.
  await expect.soft(fin).toHaveScreenshot('08-fin.png', { animations: 'disabled', maxDiffPixelRatio: 0.01 });
  await page.getByRole('button', { name: 'Continuer à faire pousser' }).click();
  await page.clock.runFor(400);
  await onglet(page, 'succes');
  await capture(page, '09-succes');
  await onglet(page, 'options');
  await capture(page, '10-options');
});
