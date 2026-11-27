import { expect, type Page, test } from '@playwright/test';

declare global {
  interface Window {
    __kevmycel: { bot(heures: number): void; session: { e: { fini: boolean; floraisons: number; renouveaux: number; sporulations: number; nutriments: number } } };
  }
}

const erreurs: string[] = [];

async function ouvrir(page: Page, url = '/?test'): Promise<void> {
  page.on('pageerror', (e) => erreurs.push(e.message));
  await page.goto(url);
  await page.getByTestId('entrer').click();
  await expect(page.locator('.titre')).toHaveCount(0);
}

test.beforeEach(() => { erreurs.length = 0; });
test.afterEach(() => { expect(erreurs).toEqual([]); });

test('premiers pas : pulser, acheter une Hyphe, voir la production', async ({ page }) => {
  await ouvrir(page);
  await expect(page.getByTestId('nutriments')).toHaveText('10');
  await page.getByTestId('acheter-0').click();
  for (let i = 0; i < 15; i++) await page.getByTestId('champignon').click();
  await expect(page.locator('.etage.tier-0 .possedes')).toContainText('1');
  await expect(page.locator('.nps')).not.toHaveText('0 /s');
  await expect(page.locator('.toast').first()).toContainText('Premier fil');
});

test('parcours complet jusqu’à l’éveil de l’Arbre-Monde', async ({ page }) => {
  test.setTimeout(240_000);
  await ouvrir(page);
  await page.getByTestId('acheter-0').click();
  await page.evaluate(() => window.__kevmycel.bot(1));
  await expect(page.locator('.puce.spores')).toBeVisible();
  await page.locator('[data-onglet=spores]').click();
  await expect(page.locator('.noeud.acquis').first()).toBeVisible();
  await page.evaluate(() => window.__kevmycel.bot(4));
  await page.locator('[data-onglet=floraison]').click();
  await expect(page.locator('.puce.ambre')).toBeVisible();
  await page.locator('[data-onglet=epreuves]').click();
  await expect(page.locator('.carte.epreuve:not(.cache)').first()).toBeVisible();
  await page.evaluate(() => window.__kevmycel.bot(10));
  await page.locator('[data-onglet=renouveau]').click();
  await expect(page.locator('.puce.graines')).toBeVisible();
  await page.evaluate(() => window.__kevmycel.bot(30));
  await expect(page.getByRole('dialog', { name: 'L’Arbre-Monde s’éveille' })).toBeVisible();
  await page.getByRole('button', { name: 'Continuer à faire pousser' }).click();
  expect(await page.evaluate(() => window.__kevmycel.session.e.fini)).toBe(true);
});

test('première sporulation par l’interface, avec confirmation', async ({ page }) => {
  await ouvrir(page);
  await page.evaluate(() => {
    const s = window.__kevmycel.session as unknown as { e: { totalRun: number; nutriments: number } };
    s.e.totalRun = 1e13;
  });
  await page.locator('[data-onglet=spores]').click();
  await page.getByTestId('sporuler').click();
  await page.getByTestId('confirmer').click();
  await expect(page.locator('.puce.spores')).toBeVisible();
  expect(await page.evaluate(() => window.__kevmycel.session.e.sporulations)).toBe(1);
});

test('la partie survit à un rechargement, et l’absence est rattrapée', async ({ page }) => {
  await ouvrir(page);
  await page.evaluate(() => window.__kevmycel.bot(0.5));
  await page.locator('[data-onglet=options]').click();
  await page.getByRole('button', { name: 'Sauvegarder', exact: true }).click();
  await expect(page.locator('.retour')).toHaveText('Sauvegardé.');
  // Au prochain chargement (avant le jeu), on recule l’horodatage de deux heures pour simuler une absence.
  await page.addInitScript(() => {
    if (sessionStorage.getItem('absence-faite')) return;
    sessionStorage.setItem('absence-faite', '1');
    const env = JSON.parse(localStorage.getItem('kevmycel.sauvegarde') ?? '{}');
    env.donnees.horodatage -= 2 * 3600 * 1000;
    let h = 0x811c9dc5;
    const s = JSON.stringify(env.donnees);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    env.somme = (h >>> 0).toString(36);
    localStorage.setItem('kevmycel.sauvegarde', JSON.stringify(env));
  });
  await page.reload();
  await expect(page.getByTestId('entrer')).toHaveText('Reprendre ma forêt');
  await page.getByTestId('entrer').click();
  await expect(page.getByRole('dialog', { name: 'Pendant ton absence' })).toBeVisible();
  await page.getByRole('button', { name: 'Reprendre', exact: true }).click();
  expect(await page.evaluate(() => window.__kevmycel.session.e.nutriments)).toBeGreaterThan(1000);
});

test('une sauvegarde abîmée retombe sur la copie de secours', async ({ page }) => {
  await ouvrir(page);
  await page.evaluate(() => window.__kevmycel.bot(0.3));
  await page.locator('[data-onglet=options]').click();
  const sauver = page.getByRole('button', { name: 'Sauvegarder', exact: true });
  await sauver.click();
  await sauver.click();
  // La sauvegarde principale est abîmée juste avant le prochain chargement.
  await page.addInitScript(() => {
    if (sessionStorage.getItem('casse-faite')) return;
    sessionStorage.setItem('casse-faite', '1');
    localStorage.setItem('kevmycel.sauvegarde', '{"cassé');
  });
  await page.reload();
  await expect(page.locator('.alerte-sauvegarde')).toBeVisible();
  await expect(page.getByTestId('entrer')).toHaveText('Reprendre ma forêt');
});

test('export puis import d’une partie', async ({ page }) => {
  await ouvrir(page);
  await page.evaluate(() => window.__kevmycel.bot(1));
  await page.locator('[data-onglet=options]').click();
  await page.getByRole('button', { name: 'Exporter' }).click();
  const code = await page.locator('textarea.code').inputValue();
  expect(code.startsWith('KM1:')).toBe(true);
  await page.locator('textarea.code').fill('nimporte quoi');
  await page.getByRole('button', { name: 'Importer' }).click();
  await expect(page.locator('.retour')).toHaveText('Ce code n’est pas valide.');
  await page.locator('textarea.code').fill(code);
  await page.getByRole('button', { name: 'Importer' }).click();
  await expect(page.locator('.retour')).toHaveText('Partie importée.');
});

test('mise en page sans débordement horizontal', async ({ page }) => {
  await ouvrir(page);
  await page.evaluate(() => window.__kevmycel.bot(2));
  for (const onglet of ['reseau', 'savoirs', 'spores', 'succes', 'options']) {
    await page.locator(`[data-onglet=${onglet}]`).click();
    const deborde = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(deborde, onglet).toBe(false);
  }
});
