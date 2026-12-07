import { expect, type Page, test } from '@playwright/test';

/**
 * Identité « planche de mycologie vivante » : la feuille de papier et son spécimen gravé, le sol en coupe
 * où court le mycélium, l’étiquette « Ensemencer », et le fil d’hyphe qui pousse vers l’option touchée
 * (bouton du titre, onglets). Le mouvement au repos s’arrête si le système demande moins de mouvement.
 */
const style = (page: Page, selecteur: string, propriete: string): Promise<string> =>
  page.locator(selecteur).first().evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), propriete);

/** Attend la fin des transitions en cours sous `selecteur`. */
const pose = (page: Page, selecteur: string): Promise<void> =>
  page.locator(selecteur).first().evaluate(async (el) => { await Promise.all(el.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished.catch(() => undefined))); });

test('écran titre : une planche, un spécimen légendé, un fil qui pousse jusqu’à l’étiquette', async ({ page }) => {
  await page.goto('/?test');
  const entrer = page.getByTestId('entrer');
  await expect(entrer).toHaveText('Ensemencer le sous-bois');
  // Deux matières : la feuille de papier et l’humus.
  expect(await style(page, '.feuille', 'background-color')).toBe('rgb(233, 226, 207)');
  expect(await style(page, '.sol', 'background-color')).toBe('rgb(13, 26, 23)');
  expect(await style(page, '.titre h1', 'font-family')).toContain('Fraunces');
  // Le spécimen et ses trois renvois numérotés, décoratifs pour un lecteur d’écran.
  await expect(page.locator('.specimen svg')).toHaveAttribute('aria-hidden', 'true');
  expect(await page.locator('.specimen text').allTextContents()).toEqual(['1 pileus', '2 lamellæ', '3 stipes']);
  // Le réseau du sol : un seul fil va vers le bouton, il part du pied du spécimen et arrive dans l’étiquette.
  const vers = page.locator('.hyphes .hyphe.vers');
  await expect(vers).toHaveCount(1);
  expect(await page.locator('.hyphes .hyphe.libre').count()).toBeGreaterThanOrEqual(7);
  const geo = await page.evaluate(() => {
    const fil = document.querySelector<SVGPathElement>('.hyphe.vers');
    const sol = document.querySelector('.sol')?.getBoundingClientRect();
    const b = document.querySelector('[data-testid=entrer]')?.getBoundingClientRect();
    const d = document.querySelector('.specimen')?.getBoundingClientRect();
    if (!fil || !sol || !b || !d) throw new Error('écran titre incomplet');
    const debut = fil.getPointAtLength(0);
    const fin = fil.getPointAtLength(fil.getTotalLength());
    return {
      debut: { x: debut.x + sol.left, y: debut.y + sol.top }, fin: { x: fin.x + sol.left, y: fin.y + sol.top },
      bouton: { g: b.left, d: b.right, h: b.top, b: b.bottom }, dessin: { g: d.left, d: d.right, b: d.bottom }, sol: sol.top,
    };
  });
  expect(Math.abs(geo.debut.y - geo.sol), 'le fil part du haut du sol').toBeLessThanOrEqual(1);
  expect(Math.abs(geo.dessin.b - geo.sol), 'le spécimen est posé sur le sol').toBeLessThanOrEqual(3);
  expect(geo.debut.x).toBeGreaterThan(geo.dessin.g);
  expect(geo.debut.x).toBeLessThan(geo.dessin.d);
  expect(geo.fin.x).toBeGreaterThan(geo.bouton.g);
  expect(geo.fin.x).toBeLessThan(geo.bouton.d);
  expect(geo.fin.y).toBeGreaterThan(geo.bouton.h);
  expect(geo.fin.y).toBeLessThan(geo.bouton.b);
  // Au repos il s’arrête à mi-chemin ; dès que l’étiquette a le focus, il pousse jusqu’au bout.
  expect(parseFloat(await style(page, '.hyphe.vers', 'stroke-dashoffset'))).toBeCloseTo(0.5);
  await page.keyboard.press('Tab');
  await expect(entrer).toBeFocused();
  await pose(page, '.hyphe.vers');
  expect(parseFloat(await style(page, '.hyphe.vers', 'stroke-dashoffset'))).toBe(0);
  // Le focus se voit : un contour épais autour de l’étiquette.
  expect(await style(page, '[data-testid=entrer]', 'outline-style')).toBe('solid');
  expect(parseFloat(await style(page, '[data-testid=entrer]', 'outline-width'))).toBeGreaterThanOrEqual(2);
  // Mouvement au repos : les fils libres poussent en boucle.
  expect(await style(page, '.hyphe.libre', 'animation-name')).toBe('pousser');
  expect(await style(page, '.hyphe.libre', 'animation-iteration-count')).toBe('infinite');
});

test('écran titre : le réseau se retisse quand la fenêtre change, sans jamais sortir du sol', async ({ page }) => {
  await page.goto('/?test');
  const trace = (): Promise<string | null> => page.locator('.hyphe.vers').getAttribute('d');
  const avant = await trace();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(trace).not.toBe(avant);
  const boite = await page.locator('.hyphes').getAttribute('viewBox');
  const sol = await page.locator('.sol').boundingBox();
  expect(boite).toBe(`0 0 ${Math.round(sol?.width ?? 0)} ${Math.round(sol?.height ?? 0)}`);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);
  // Couché, l’étiquette et le nom du jeu restent entiers à l’écran.
  await expect(page.getByTestId('entrer')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.titre h1')).toBeInViewport({ ratio: 1 });
});

test('en jeu : étiquettes de spécimen, figures numérotées en latin, fil d’hyphe vers l’onglet ouvert', async ({ page }) => {
  await page.goto('/?test');
  await page.getByTestId('entrer').click();
  await expect(page.locator('.titre')).toHaveCount(0);
  // Réserves : une étiquette de papier sur l’humus. Feuille : papier, encre.
  expect(await style(page, '.ressource.principale', 'background-color')).toBe('rgb(233, 226, 207)');
  expect(await style(page, '.barre', 'background-color')).toBe('rgb(13, 26, 23)');
  expect(await style(page, '.contenu', 'background-color')).toBe('rgb(233, 226, 207)');
  expect(await style(page, '.contenu h2', 'color')).toBe('rgb(13, 26, 23)');
  // Première figure : son numéro de renvoi et son nom latin.
  await expect(page.locator('.etage.tier-0 .latin')).toHaveText('Hypha prima');
  expect(await page.locator('.etage.tier-0 .icone').evaluate((el) => getComputedStyle(el, '::after').content)).toBe('counter(figure)');
  // La consigne est une note en marge, pas une bulle.
  expect(await style(page, '.astuce', 'background-color')).toBe('rgba(0, 0, 0, 0)');
  expect(await page.locator('.astuce').evaluate((el) => getComputedStyle(el, '::before').content)).toBe('"N. B. "');
  // Onglets : chacun a son fil ; celui de l’onglet ouvert a poussé jusqu’au bout, les autres n’en montrent que l’amorce.
  const onglets = page.locator('.onglet:not(.cache)');
  expect(await onglets.count()).toBeGreaterThanOrEqual(2);
  expect(await page.locator('.onglet:not(.cache) .fil .brin').count()).toBe(await onglets.count());
  await pose(page, '[data-onglet=reseau] .brin');
  expect(parseFloat(await style(page, '[data-onglet=reseau] .brin', 'stroke-dashoffset'))).toBe(0);
  expect(parseFloat(await style(page, '[data-onglet=options] .brin', 'stroke-dashoffset'))).toBeCloseTo(0.8);
  await page.locator('[data-onglet=options]').click();
  await page.mouse.move(0, 0);
  await page.getByTestId('champignon').focus();
  await pose(page, '[data-onglet=options] .brin');
  await pose(page, '[data-onglet=reseau] .brin');
  expect(parseFloat(await style(page, '[data-onglet=options] .brin', 'stroke-dashoffset'))).toBe(0);
  expect(parseFloat(await style(page, '[data-onglet=reseau] .brin', 'stroke-dashoffset'))).toBeCloseTo(0.8);
  // Le fil ne prend aucun toucher : c’est le bouton qui répond.
  expect(await style(page, '.onglet .fil', 'pointer-events')).toBe('none');
  // Une fenêtre est une fiche de papier.
  await page.getByRole('button', { name: 'Tout effacer' }).click();
  expect(await style(page, '.modale', 'background-color')).toBe('rgb(233, 226, 207)');
  expect(await style(page, '.modale h2', 'font-family')).toContain('Fraunces');
});

test('mouvement réduit : le réseau du titre et le nœud des onglets ne bougent plus', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: test.info().project.use.baseURL, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto('/?test');
  await expect(page.locator('.hyphe.libre').first()).toBeAttached();
  expect(await style(page, '.hyphe.libre', 'animation-name')).toBe('none');
  expect(await style(page, '.hyphe.rameau', 'animation-name')).toBe('none');
  expect(await style(page, '.spore', 'animation-name')).toBe('none');
  await page.getByTestId('entrer').click();
  await expect(page.locator('.titre')).toHaveCount(0);
  expect(await style(page, '.onglet.actif .noeud-fil', 'animation-name')).toBe('none');
  await ctx.close();
});
