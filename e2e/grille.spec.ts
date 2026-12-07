import { type Browser, type BrowserContext, expect, type Page, test } from '@playwright/test';
import { TITRES } from '../src/core/eloge';
import { animationsFinies, ciblesTropPetites, mesurerTextes } from './support/mesures';

/**
 * Grille de qualité tirée du top 10 mobile, mesurée sur deux téléphones debout (412 × 915 et 360 × 640) :
 * accueil à un seul gros bouton sous le pouce, un toucher avant de jouer, premier geste guidé par une
 * main fantôme (fait en moins de 10 s), aucun toucher sans réponse, cibles d’au moins 44 px, textes à
 * 4,5:1 au moins, réussites fêtées en file sans arrêter le jeu.
 */
const TELEPHONES = [{ width: 412, height: 915 }, { width: 360, height: 640 }] as const;

interface Sonde {
  session: {
    e: { stats: { clics: number }; achetes: number[]; guideFait: boolean; totalRun: number; nutriments: number; sporulations: number };
    sauver(): boolean;
  };
  bot(heures: number): void;
}
const sonde = <T>(page: Page, f: (k: Sonde) => T): Promise<T> =>
  page.evaluate((code) => (new Function('k', `return (${code})(k)`) as (k: Sonde) => T)((window as unknown as { __kevmycel: Sonde }).__kevmycel), f.toString());

async function telephone(browser: Browser, taille: { width: number; height: number }, mouvementReduit = false): Promise<{ ctx: BrowserContext; page: Page; erreurs: string[] }> {
  const ctx = await browser.newContext({
    baseURL: test.info().project.use.baseURL, viewport: taille, hasTouch: true, isMobile: true, deviceScaleFactor: 2,
    reducedMotion: mouvementReduit ? 'reduce' : 'no-preference',
  });
  const page = await ctx.newPage();
  const erreurs: string[] = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  return { ctx, page, erreurs };
}

/** Textes sous 4,5:1, hors messages en train de s’effacer. */
async function textesFaibles(page: Page, racine: string): Promise<string[]> {
  await animationsFinies(page);
  const mesures = await mesurerTextes(page, racine);
  expect(mesures.length, `des textes sont mesurés sous ${racine}`).toBeGreaterThan(0);
  return mesures.filter((m) => m.contraste < 4.5 && !/\.part\b/.test(m.qui)).map((m) => `${m.qui} : ${m.contraste}:1`);
}

const petites = async (page: Page): Promise<string[]> => (await ciblesTropPetites(page)).map((c) => `${c.qui} ${c.largeur}×${c.hauteur}`);

/** Retards d’arrivée (en secondes) des enfants d’un bloc dont les éléments arrivent en file. */
const retards = (page: Page, selecteur: string): Promise<number[]> =>
  page.locator(`${selecteur} > *`).evaluateAll((els) => els.map((el) => parseFloat(getComputedStyle(el).animationDelay)));

/** Toucher au doigt, au centre de l’élément, même s’il est indisponible (un vrai doigt ne demande pas la permission). */
async function toucher(page: Page, selecteur: string): Promise<void> {
  const b = await page.locator(selecteur).boundingBox();
  if (!b) throw new Error(`${selecteur} introuvable`);
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
}

/** Bout du doigt de la main fantôme (le point qu’elle désigne), en pixels de la fenêtre. */
async function boutDuDoigt(page: Page): Promise<{ x: number; y: number }> {
  const b = await page.getByTestId('main-fantome').boundingBox();
  if (!b) throw new Error('main fantôme absente');
  return { x: b.x + 29, y: b.y + 7 };
}

for (const taille of TELEPHONES) {
  const nom = `${taille.width} × ${taille.height}`;

  test(`grille ${nom} : accueil, premier geste guidé, refus expliqué, cibles et contrastes`, async ({ browser }) => {
    test.setTimeout(240_000);
    const { ctx, page, erreurs } = await telephone(browser, taille);
    const t0 = Date.now();
    await page.goto('/?test');

    // Accueil : un seul gros bouton, centré entre 72 et 79 % de la hauteur, ni logo de studio ni mur de texte.
    const entrer = page.getByTestId('entrer');
    await expect(entrer).toBeVisible();
    expect(Date.now() - t0, 'premier écran prêt en moins de 4 s').toBeLessThan(4000);
    const b = await entrer.boundingBox();
    if (!b) throw new Error('bouton d’entrée introuvable');
    expect(b.width, 'largeur du bouton principal').toBeGreaterThanOrEqual(240);
    expect(b.height, 'hauteur du bouton principal').toBeGreaterThanOrEqual(52);
    const centre = (b.y + b.height / 2) / taille.height;
    expect(centre, `bouton principal à ${(centre * 100).toFixed(1)} % de la hauteur`).toBeGreaterThanOrEqual(0.72);
    expect(centre).toBeLessThanOrEqual(0.79);
    expect(b.x, 'bouton dans l’écran').toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(taille.width);
    await expect(page.locator('.titre button')).toHaveCount(1);
    await expect(entrer).toHaveText('Ensemencer le sous-bois');
    const texteTitre = (await page.locator('.titre').innerText()).replace(/\s+/g, ' ');
    expect(texteTitre).not.toMatch(/présente|studio/i);
    expect(texteTitre.length, 'pas de mur de texte à l’accueil').toBeLessThan(160);
    expect(await textesFaibles(page, '.titre')).toEqual([]);
    expect(await petites(page)).toEqual([]);
    // Tant que l’accueil est affiché, pas de main : elle n’arrive qu’avec le jeu.
    await expect(page.getByTestId('main-fantome')).toBeHidden();

    // Un seul toucher avant de jouer.
    let touchers = 0;
    await entrer.tap();
    touchers++;
    const main = page.getByTestId('main-fantome');
    await expect(main).toBeVisible();
    expect(touchers, 'touchers avant de pouvoir jouer').toBeLessThanOrEqual(2);

    // La main désigne le champignon, ne prend aucun toucher ; la cible est éclairée, le reste assombri.
    expect(await main.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none');
    const champignon = page.getByTestId('champignon');
    await expect(champignon).toHaveClass(/cible-guide/);
    await expect(page.locator('.astuce')).toHaveText('Touche le grand champignon pour récolter tes premiers nutriments.');
    expect(await page.locator('.liste-etages').evaluate((el) => getComputedStyle(el).filter)).toContain('brightness');
    expect(await page.locator('.astuce').evaluate((el) => getComputedStyle(el).filter)).toBe('none');
    await expect.poll(async () => {
      const d = await boutDuDoigt(page);
      return page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.getAttribute('data-testid'), d);
    }, { message: 'sous le doigt de la main : le champignon' }).toBe('champignon');

    // Premier geste, fait à travers la main, en moins de 10 s depuis l’ouverture.
    const doigt = await boutDuDoigt(page);
    await page.touchscreen.tap(doigt.x, doigt.y);
    expect(await sonde(page, (k) => k.session.e.stats.clics), 'le toucher à travers la main pulse le champignon').toBe(1);
    const duree = Date.now() - t0;
    expect(duree, `premier geste en ${(duree / 1000).toFixed(1)} s`).toBeLessThan(10_000);

    // Deuxième temps : la main passe à la première Hyphe, visible à l’écran, et la consigne change.
    const hyphe = page.getByTestId('acheter-0');
    await expect(hyphe).toHaveClass(/cible-guide/);
    await expect(champignon).not.toHaveClass(/cible-guide/);
    await expect(page.locator('.astuce')).toContainText('Fais pousser une Hyphe');
    await expect(hyphe).toBeInViewport({ ratio: 1 });
    expect(await page.locator('.scene .toile').evaluate((el) => getComputedStyle(el).filter)).toContain('brightness');
    await expect.poll(async () => {
      const d = await boutDuDoigt(page);
      return page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('button')?.getAttribute('data-testid'), d);
    }, { message: 'sous le doigt de la main : le bouton de la première Hyphe' }).toBe('acheter-0');
    const doigt2 = await boutDuDoigt(page);
    await page.touchscreen.tap(doigt2.x, doigt2.y);
    expect(await sonde(page, (k) => k.session.e.achetes[0])).toBe(1);

    // Le guide s’efface pour de bon : plus de main, plus rien d’assombri, drapeau dans la partie.
    await expect(main).toBeHidden();
    await expect(page.locator('.cible-guide')).toHaveCount(0);
    await expect.poll(() => page.locator('.liste-etages').evaluate((el) => getComputedStyle(el).filter)).toBe('none');
    expect(await sonde(page, (k) => k.session.e.guideFait)).toBe(true);

    // Aucun toucher sans réponse : le bouton trop cher tressaille et dit ce qu’il manque.
    await expect(hyphe).toHaveAttribute('aria-disabled', 'true');
    await toucher(page, '[data-testid=acheter-0]');
    await expect(hyphe).toHaveClass(/refus/);
    await expect(page.locator('.toast').filter({ hasText: /^Il manque .+ nutriments? pour Hyphe\.$/ })).toHaveCount(1);
    await toucher(page, '[data-testid=acheter-0]');
    await expect(page.locator('.toast').filter({ hasText: 'Il manque' }), 'le même refus ne s’empile pas').toHaveCount(1);
    expect(await sonde(page, (k) => k.session.e.achetes[0]), 'le refus n’achète rien').toBe(1);
    expect(await textesFaibles(page, '.app')).toEqual([]);
    expect(await petites(page)).toEqual([]);

    // Au retour, le bouton propose de reprendre et la main ne revient pas.
    expect(await sonde(page, (k) => k.session.sauver())).toBe(true);
    await page.reload();
    await expect(page.getByTestId('entrer')).toHaveText('Reprendre ma culture');
    await page.getByTestId('entrer').tap();
    await expect(page.locator('.titre')).toHaveCount(0);
    await expect(page.getByTestId('main-fantome')).toBeHidden();
    await expect(page.locator('.cible-guide')).toHaveCount(0);

    // Tous les écrans du jeu : textes lisibles (boutons indisponibles compris) et cibles d’au moins 44 px.
    await sonde(page, (k) => k.bot(13));
    const onglets = await page.locator('.onglet:not(.cache)').evaluateAll((bs) => bs.map((x) => (x as HTMLElement).dataset['onglet'] ?? ''));
    expect(onglets.length).toBeGreaterThan(6);
    for (const id of onglets) {
      await page.locator(`[data-onglet=${id}]`).tap();
      expect(await textesFaibles(page, '.app'), `contrastes de l’écran ${id}`).toEqual([]);
      expect(await petites(page), `cibles de l’écran ${id}`).toEqual([]);
    }
    // Fenêtre par-dessus le jeu.
    await page.locator('[data-onglet=options]').tap();
    await page.getByRole('button', { name: 'Tout effacer' }).tap();
    await expect(page.getByRole('dialog', { name: 'Tout effacer' })).toBeVisible();
    expect(await textesFaibles(page, '.modale-fond')).toEqual([]);
    expect(await petites(page)).toEqual([]);
    await page.getByRole('button', { name: 'Annuler' }).tap();

    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1), 'rien ne déborde').toBe(false);
    expect(erreurs).toEqual([]);
    await ctx.close();
  });
}

test('grille : une réussite est fêtée en file, sans arrêter le jeu, la prochaine récompense en dernier', async ({ browser }) => {
  const { ctx, page, erreurs } = await telephone(browser, TELEPHONES[0]);
  await page.goto('/?test');
  await page.getByTestId('entrer').tap();
  await sonde(page, (k) => { k.session.e.totalRun = 1e13; k.session.e.achetes[0] = 1; });
  await page.locator('[data-onglet=spores]').tap();
  await page.getByTestId('sporuler').tap();
  await page.getByTestId('confirmer').tap();

  const carte = page.getByTestId('eloge');
  await expect(carte).toBeVisible();
  expect(await carte.evaluate((el) => getComputedStyle(el).pointerEvents), 'la carte ne prend aucun toucher').toBe('none');
  await expect(carte.locator('p')).toHaveCount(4);
  expect(await carte.locator('p').evaluateAll((ps) => ps.map((p) => p.className))).toEqual(['eloge-titre', 'eloge-performance', 'eloge-gain', 'eloge-suite']);
  expect(TITRES as readonly string[]).toContain(await carte.locator('.eloge-titre').innerText());
  await expect(carte.locator('.eloge-performance')).toContainText('Ta toute première sporulation');
  await expect(carte.locator('.eloge-gain')).toHaveText(/^\+\d+ spores?$/);
  await expect(carte.locator('.eloge-suite')).toContainText('arbre des spores');
  // Une ligne toutes les 300 ms, avec un rebond de 300 à 450 ms.
  expect(await retards(page, '[data-testid=eloge]')).toEqual([0, 0.3, 0.6, 0.9]);
  const rebond = await carte.locator('p').first().evaluate((el) => parseFloat(getComputedStyle(el).animationDuration));
  expect(rebond).toBeGreaterThanOrEqual(0.3);
  expect(rebond).toBeLessThanOrEqual(0.45);

  // Pendant la fête, le champignon sous la carte répond toujours.
  const avant = await sonde(page, (k) => k.session.e.stats.clics);
  const c = await page.getByTestId('champignon').boundingBox();
  if (!c) throw new Error('champignon introuvable');
  await page.touchscreen.tap(c.x + c.width / 2, c.y + c.height / 2);
  expect(await sonde(page, (k) => k.session.e.stats.clics)).toBe(avant + 1);

  // Une fois les lignes arrivées : textes lisibles, puis la carte s’efface toute seule.
  await expect.poll(() => carte.locator('.eloge-suite').evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  expect(await textesFaibles(page, '[data-testid=eloge]')).toEqual([]);
  await expect(carte).toBeHidden({ timeout: 9000 });

  // La deuxième réussite ne porte pas le même titre.
  const premier = await sonde(page, (k) => { k.session.e.totalRun = 1e13; return k.session.e.sporulations; });
  expect(premier).toBe(1);
  await page.getByTestId('sporuler').tap();
  await expect(carte).toBeVisible();
  await expect(carte.locator('.eloge-titre')).toHaveText(TITRES[1]);
  await expect(carte.locator('.eloge-performance')).toHaveText(/spores|sporulation/);

  // Fin du jeu : la fenêtre arrive aussi en file, le bouton pour continuer en dernier.
  await sonde(page, (k) => k.bot(45));
  const fin = page.getByRole('dialog', { name: 'L’Arbre-Monde s’éveille' });
  await expect(fin).toBeVisible();
  expect(await retards(page, '.modale.fin')).toEqual([0, 0.3, 0.6, 0.9, 1.2]);
  expect(await fin.locator('> *').last().evaluate((el) => el.querySelector('button')?.textContent)).toBe('Continuer à faire pousser');
  await expect.poll(() => fin.locator('.boutons').evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  expect(await textesFaibles(page, '.modale-fond')).toEqual([]);
  expect(await petites(page)).toEqual([]);
  expect(erreurs).toEqual([]);
  await ctx.close();
});

test('grille : en mouvement réduit, la réussite arrive d’un coup', async ({ browser }) => {
  const { ctx, page, erreurs } = await telephone(browser, TELEPHONES[1], true);
  await page.goto('/?test');
  await page.getByTestId('entrer').tap();
  await expect(page.getByTestId('main-fantome')).toBeVisible();
  expect(await page.locator('.main-fantome svg').evaluate((el) => getComputedStyle(el).animationName), 'la main ne bouge pas').toBe('none');
  await sonde(page, (k) => { k.session.e.totalRun = 1e13; k.session.e.achetes[0] = 1; });
  await page.locator('[data-onglet=spores]').tap();
  await page.getByTestId('sporuler').tap();
  await page.getByTestId('confirmer').tap();
  await expect(page.getByTestId('eloge')).toBeVisible();
  expect(await retards(page, '[data-testid=eloge]')).toEqual([0, 0, 0, 0]);
  expect(erreurs).toEqual([]);
  await ctx.close();
});
