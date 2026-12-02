import { devices, expect, type Page, test } from '@playwright/test';

/** Accessibilité : tout se joue au clavier et au doigt, et les fenêtres se comportent comme des fenêtres. */

interface Crochet {
  session: { e: { stats: { clics: number }; nutriments: number; options: { notation: string; son: boolean; effets: boolean; seuilSporulation: number } }; sauver(): boolean };
  ui: { son: { actif: boolean } };
}
const crochet = (page: Page) => page.evaluate(() => (window as unknown as { __kevmycel: Crochet }).__kevmycel.session.e.stats.clics);

const erreurs: string[] = [];

async function ouvrir(page: Page): Promise<void> {
  page.on('pageerror', (e) => erreurs.push(e.message));
  await page.goto('/?test');
  await page.getByTestId('entrer').click();
  await expect(page.locator('.titre')).toHaveCount(0);
}

/** Simule un aller-retour de l’onglet, revenu deux heures plus tard. */
async function absenceDeDeuxHeures(page: Page): Promise<void> {
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    const vrai = Date.now.bind(Date);
    Date.now = () => vrai() + 2 * 3600 * 1000;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

test.beforeEach(() => { erreurs.length = 0; });
test.afterEach(() => { expect(erreurs).toEqual([]); });

test('écran titre : Entrée fait entrer dans le sous-bois', async ({ page }) => {
  page.on('pageerror', (e) => erreurs.push(e.message));
  await page.goto('/?test');
  await expect(page.getByTestId('entrer')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('.titre')).toHaveCount(0);
  await expect(page.getByTestId('nutriments')).toHaveText('10');
});

test('champignon au clavier : une pulsation par appui, pas de clic automatique en maintenant la touche', async ({ page }) => {
  await ouvrir(page);
  const champignon = page.getByTestId('champignon');
  await champignon.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press(' ');
  expect(await crochet(page)).toBe(2);
  // Touche maintenue : le navigateur répète keydown (repeat = true) une trentaine de fois par seconde.
  await page.keyboard.down('Enter');
  for (let i = 0; i < 20; i++) await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  expect(await crochet(page)).toBe(3);
});

test('fenêtre de confirmation : Échap annule, Tab reste dedans, le focus revient au bouton', async ({ page }) => {
  await ouvrir(page);
  await page.evaluate(() => window.__kevmycel.bot(0.3));
  const avant = await page.evaluate(() => window.__kevmycel.session.e.nutriments);
  await page.locator('[data-onglet=options]').click();
  const effacer = page.getByRole('button', { name: 'Tout effacer' });
  await effacer.focus();
  await page.keyboard.press('Enter');
  const fenetre = page.getByRole('dialog', { name: 'Tout effacer' });
  await expect(fenetre).toBeVisible();
  await expect(page.getByTestId('confirmer')).toBeFocused();
  // Tab et Maj+Tab tournent entre « Annuler » et « Effacer » sans jamais sortir de la fenêtre.
  for (const touche of ['Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab']) {
    await page.keyboard.press(touche);
    expect(await fenetre.evaluate((f) => f.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(fenetre).toHaveCount(0);
  await expect(effacer).toBeFocused();
  expect(await page.evaluate(() => window.__kevmycel.session.e.nutriments)).toBeGreaterThanOrEqual(avant);
});

test('fenêtre d’absence : Échap la ferme', async ({ page }) => {
  await ouvrir(page);
  await page.evaluate(() => window.__kevmycel.bot(0.3));
  await absenceDeDeuxHeures(page);
  const fenetre = page.getByRole('dialog', { name: 'Pendant ton absence' });
  await expect(fenetre).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reprendre', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(fenetre).toHaveCount(0);
});

test('une absence pendant une confirmation la remplace sans rien effacer', async ({ page }) => {
  await ouvrir(page);
  await page.evaluate(() => window.__kevmycel.bot(0.3));
  await page.locator('[data-onglet=options]').click();
  await page.getByRole('button', { name: 'Tout effacer' }).click();
  await expect(page.getByRole('dialog', { name: 'Tout effacer' })).toBeVisible();
  await absenceDeDeuxHeures(page);
  await expect(page.getByRole('dialog', { name: 'Tout effacer' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Reprendre', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.evaluate(() => window.__kevmycel.session.e.nutriments)).toBeGreaterThan(1000);
  // La confirmation abandonnée ne revient pas, et un nouvel effacement redemande bien confirmation.
  await page.getByRole('button', { name: 'Tout effacer' }).click();
  await expect(page.getByRole('dialog', { name: 'Tout effacer' })).toBeVisible();
  await page.getByRole('button', { name: 'Annuler' }).click();
  expect(await page.evaluate(() => window.__kevmycel.session.e.nutriments)).toBeGreaterThan(1000);
});

test('import d’une partie : les cases d’options et le son suivent la partie importée', async ({ page }) => {
  await ouvrir(page);
  await page.evaluate(() => window.__kevmycel.bot(0.5));
  await page.locator('[data-onglet=options]').click();
  const notation = page.getByLabel('Notation scientifique');
  const sons = page.getByLabel('Sons', { exact: true });
  await notation.check();
  await sons.uncheck();
  await page.getByRole('button', { name: 'Exporter' }).click();
  const code = await page.locator('textarea.code').inputValue();
  await notation.uncheck();
  await sons.check();
  await page.locator('textarea.code').fill(code);
  await page.getByRole('button', { name: 'Importer' }).click();
  await expect(page.locator('.retour')).toHaveText('Partie importée.');
  await expect(notation).toBeChecked();
  await expect(sons).not.toBeChecked();
  expect(await page.evaluate(() => (window as unknown as { __kevmycel: Crochet }).__kevmycel.ui.son.actif)).toBe(false);
  // Tout effacer remet les réglages par défaut, cases comprises.
  await page.getByRole('button', { name: 'Tout effacer' }).click();
  await page.getByTestId('confirmer').click();
  await page.locator('[data-onglet=options]').click();
  await expect(notation).not.toBeChecked();
  await expect(sons).toBeChecked();
});

test('quantité d’achat et boutons d’achat annoncés au lecteur d’écran', async ({ page }) => {
  await ouvrir(page);
  await expect(page.getByRole('button', { name: '×1', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '×10' }).click();
  await expect(page.getByRole('button', { name: '×10' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: '×1', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('acheter-0')).toHaveAttribute('aria-label', /^Acheter 10 Hyphe pour .+ nutriments$/);
  await page.getByRole('button', { name: '×1', exact: true }).click();
  await page.getByRole('button', { name: /^Acheter 1 Hyphe pour 10 nutriments$/ }).click();
  await expect(page.locator('.etage.tier-0 .possedes')).toContainText('1');
});

test('partie d’une version plus récente du jeu : prévenu, et jamais écrasée', async ({ page }) => {
  await ouvrir(page);
  await page.evaluate(() => window.__kevmycel.bot(0.3));
  await page.evaluate(() => (window as unknown as { __kevmycel: Crochet }).__kevmycel.session.sauver());
  // La partie est réécrite par « une version plus récente » juste avant le prochain chargement
  // (après la sauvegarde de fermeture de la page actuelle).
  await page.addInitScript(() => {
    if (sessionStorage.getItem('futur-fait')) return;
    sessionStorage.setItem('futur-fait', '1');
    const env = JSON.parse(localStorage.getItem('kevmycel.sauvegarde') ?? '{}');
    env.v = 99;
    localStorage.setItem('kevmycel.sauvegarde', JSON.stringify(env));
  });
  await page.reload();
  await expect(page.getByTestId('version-future')).toBeVisible();
  const futur = await page.evaluate(() => localStorage.getItem('kevmycel.sauvegarde'));
  expect(JSON.parse(futur ?? '{}').v).toBe(99);
  await page.getByTestId('entrer').click();
  await page.locator('[data-onglet=options]').click();
  await page.getByRole('button', { name: 'Sauvegarder', exact: true }).click();
  await expect(page.locator('.retour')).toContainText('version plus récente');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('pagehide'));
  });
  expect(await page.evaluate(() => localStorage.getItem('kevmycel.sauvegarde'))).toBe(futur);
  await expect(page.locator('.toast.alerte')).toHaveCount(0);
});

test('écran titre : le jeu derrière n’est pas atteignable, Tab ne mène qu’au bouton d’entrée', async ({ page }) => {
  page.on('pageerror', (e) => erreurs.push(e.message));
  await page.goto('/?test');
  await expect(page.getByTestId('entrer')).toBeVisible();
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement === document.body || document.activeElement?.getAttribute('data-testid') === 'entrer')).toBe(true);
  }
  // Le champignon, caché derrière le titre, ne pulse pas.
  expect(await crochet(page)).toBe(0);
  await expect(page.locator('main.jeu')).toHaveAttribute('inert', '');
  await page.getByTestId('entrer').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('main.jeu')).not.toHaveAttribute('inert', '');
  // Entré au clavier : le focus est sur le champignon, Entrée pulse aussitôt, Tab mène aux onglets.
  await expect(page.getByTestId('champignon')).toBeFocused();
  await page.keyboard.press('Enter');
  expect(await crochet(page)).toBe(1);
  await page.keyboard.press('Tab');
  await expect(page.locator('[data-onglet=reseau]')).toBeFocused();
});

test('fenêtre ouverte : le jeu derrière est inerte, puis ne l’est plus à la fermeture', async ({ page }) => {
  await ouvrir(page);
  await page.evaluate(() => window.__kevmycel.bot(0.3));
  await page.locator('[data-onglet=options]').click();
  await page.getByRole('button', { name: 'Tout effacer' }).click();
  await expect(page.locator('main.jeu')).toHaveAttribute('inert', '');
  await expect(page.locator('header.barre')).toHaveAttribute('inert', '');
  await page.keyboard.press('Escape');
  await expect(page.locator('main.jeu')).not.toHaveAttribute('inert', '');
  await expect(page.getByRole('button', { name: 'Tout effacer' })).toBeFocused();
});

test('achat au clavier : le focus reste sur le bouton devenu trop cher, Tab continue à la ligne suivante', async ({ page }) => {
  await ouvrir(page);
  await page.evaluate(() => { window.__kevmycel.session.e.nutriments = 12; });
  const hyphe = page.getByTestId('acheter-0');
  await hyphe.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.etage.tier-0 .possedes')).toHaveText('1 possédé');
  // Plus assez de nutriments : indisponible, mais toujours sous le focus (il ne retombe pas au début de la page).
  await expect(hyphe).toHaveAttribute('aria-disabled', 'true');
  await expect(hyphe).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.etage.tier-0 .possedes')).toHaveText('1 possédé');
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('acheter-1')).toBeFocused();
});

test('savoir appris au clavier : le focus passe à la carte suivante', async ({ page }) => {
  await ouvrir(page);
  await page.evaluate(() => window.__kevmycel.bot(0.3));
  await page.evaluate(() => { window.__kevmycel.session.e.nutriments = 1e12; });
  await page.locator('[data-onglet=savoirs]').click();
  const cartes = page.locator('.carte.savoir');
  expect(await cartes.count()).toBeGreaterThan(1);
  const premier = await cartes.first().locator('h3').textContent();
  const second = await cartes.nth(1).locator('h3').textContent();
  await cartes.first().locator('button').focus();
  await page.keyboard.press('Enter');
  await expect(cartes.first().locator('h3')).not.toHaveText(premier ?? '');
  const focus = await page.evaluate(() => document.activeElement?.closest('.carte')?.querySelector('h3')?.textContent);
  expect(focus).toBe(second);
});

test('un bouton indisponible ne réagit ni au clic ni au doigt', async ({ page }) => {
  await ouvrir(page);
  await page.evaluate(() => window.__kevmycel.bot(12));
  await page.locator('[data-onglet=epreuves]').click();
  const entrer = page.locator('.carte.epreuve:not(.cache) button').first();
  // Une épreuve surmontée : son bouton est indisponible.
  await page.evaluate(() => {
    (window as unknown as { __kevmycel: { session: { e: { defisFinis: string[] } } } }).__kevmycel.session.e.defisFinis.push('secheresse');
  });
  await expect(entrer).toHaveText('Surmontée');
  await expect(entrer).toHaveAttribute('aria-disabled', 'true');
  await entrer.click({ force: true });
  await entrer.dispatchEvent('click');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test.describe('écran tactile', () => {
  // Téléphone émulé dans les deux profils : la mesure concerne le pointeur grossier (doigt).
  const { defaultBrowserType: _ignore, ...telephone } = devices['Pixel 7'];
  test.use(telephone);

  test('chaque cible fait au moins 44 px', async ({ page }) => {
    await ouvrir(page);
    await page.evaluate(() => window.__kevmycel.bot(12));
    const onglets = await page.locator('.onglet:not(.cache)').evaluateAll((bs) => bs.map((b) => (b as HTMLElement).dataset['onglet'] ?? ''));
    expect(onglets.length).toBeGreaterThan(5);
    const petites: string[] = [];
    for (const id of onglets) {
      await page.locator(`[data-onglet=${id}]`).tap();
      petites.push(...await page.evaluate((nom) => {
        const cibles = [...document.querySelectorAll<HTMLElement>('button, input, textarea, select')]
          .filter((el) => el.offsetParent !== null)
          // Une case à cocher se touche par toute sa ligne (son libellé).
          .map((el) => (el instanceof HTMLInputElement && el.type === 'checkbox' ? el.closest('label') ?? el : el));
        return cibles.flatMap((el) => {
          const r = el.getBoundingClientRect();
          return r.width < 44 || r.height < 44 ? [`${nom} : ${el.className || el.tagName} « ${(el.textContent ?? '').trim().slice(0, 20)} » ${Math.round(r.width)}×${Math.round(r.height)}`] : [];
        });
      }, id));
    }
    expect(petites).toEqual([]);
  });
});

test('glisser ou tapoter sur le panneau ne surligne aucun texte', async ({ page }) => {
  await ouvrir(page);
  const consigne = page.locator('#panneau p, .panneau p, p').filter({ hasText: /\w{4,}/ }).first();
  const boite = (await consigne.boundingBox())!;
  await page.evaluate(() => getSelection()?.removeAllRanges());
  // Balayage du doigt en travers de la consigne, puis tapotements rapides (un triple appui choisit un paragraphe)
  await page.mouse.move(boite.x + 4, boite.y + boite.height / 2);
  await page.mouse.down();
  await page.mouse.move(boite.x + boite.width - 4, boite.y + boite.height / 2, { steps: 10 });
  await page.mouse.up();
  await consigne.click({ clickCount: 3 });
  expect(await page.evaluate(() => getSelection()?.toString() ?? '')).toBe('');
});
