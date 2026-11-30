/**
 * Parcours complet de l'appli Android de Kevmycel sur un vrai Android (émulateur de la CI ou
 * téléphone branché en USB) : installation, démarrage, polices embarquées, pont natif, entrée au
 * doigt, champignon pulsé au doigt, options, bouton retour (fenêtre, onglet, réseau), arrière-plan
 * (forêt enregistrée), paysage, cadence d'images, puis sortie de l'appli.
 *
 * Lancer : npm run mobile:test -- [chemin/vers/app.apk]
 * (APK de debug par défaut : il autorise l'inspection de la WebView par adb)
 */
import { back, check, diag, finish, homeAndBack, inForeground, launch, measureFps, MIN_FPS, rotate, sh, shot, sleep, tapOn, until, VERSION } from './android-kit.mjs';

const APK = process.argv[2] || 'android/app/build/outputs/apk/debug/app-debug.apk';

// Prédicats exécutés dans la page : ils ne dépendent que de leur argument (sonde en lecture seule du jeu).
const etat = () => window.__kevmycelEtat?.();
const onglet = (o) => { const e = window.__kevmycelEtat?.(); return !!e && !e.titre && !e.fenetre && e.onglet === o; };
const fenetre = () => !!window.__kevmycelEtat?.().fenetre;

/** Toucher, puis attente du résultat ; sur l'émulateur lent un toucher se perd parfois : on réessaie. */
async function toucherVers(page, sel, libelle, fn, arg = null) {
  for (let essai = 1; essai <= 3; essai++) {
    if (await page.evaluate((s) => !!document.querySelector(s), sel)) await tapOn(page, sel);
    if (await page.waitForFunction(fn, arg, { timeout: 8000 }).then(() => true, () => false)) return check(true, libelle);
    console.log(`      essai ${essai} : ${libelle} pas encore là`);
  }
  await diag(libelle);
  return check(false, libelle);
}

/** Bouton retour, puis attente de l'état attendu. */
async function retourVers(page, libelle, fn, arg = null) {
  await back();
  if (await until(page, libelle, fn, 8000, arg)) return check(true, libelle);
  await diag(libelle);
  return check(false, libelle);
}

let error = null;
try {
  const t0 = Date.now();
  const page = await launch(APK);
  await until(page, 'le jeu démarre', () => !!window.__kevmycelEtat?.().titre, 120000);
  check(true, `appli ouverte et écran titre affiché en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  // Charge les polices depuis les fichiers de l'appli (elles ne sont lues qu'à leur premier usage).
  await page.evaluate(() => Promise.all(['800 20px Fraunces', '700 20px Nunito'].map((f) => document.fonts.load(f))).then(() => document.fonts.ready)).catch(() => {});
  check(
    await page.evaluate(() => ['Fraunces', 'Nunito'].every((n) => [...document.fonts].some((f) => f.family.replace(/"/g, '') === n && f.status === 'loaded'))),
    'polices embarquées chargées (hors ligne)',
  );
  check(await page.evaluate(() => window.Capacitor?.isNativePlatform() && document.documentElement.classList.contains('natif')), 'pont natif Capacitor actif');
  check((await sh('logcat -d -s Capacitor/Console:*')).includes(`KEVMYCEL natif prêt v${VERSION}`), `bouton retour branché (journal : « natif prêt v${VERSION} »)`);
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'portrait : aucun débordement horizontal');
  await sleep(1500);
  await shot('1-titre');

  // Entrée dans le sous-bois au doigt, puis le champignon pulsé au doigt : les nutriments montent.
  await toucherVers(page, '[data-testid=entrer]', 'entrée dans le sous-bois au toucher', onglet, 'reseau');
  await sleep(800);
  const avant = (await page.evaluate(etat)).nutriments;
  for (let k = 0; k < 6; k++) { await tapOn(page, '[data-testid=champignon]'); await sleep(250); }
  const apres = (await page.evaluate(etat)).nutriments;
  if (!check(apres > avant, `champignon pulsé au doigt : nutriments ${avant.toFixed(1)} → ${apres.toFixed(1)}`)) await diag('champignon');
  await shot('2-reseau');
  const fps = await measureFps(page);
  check(fps >= MIN_FPS, `cadence sur le réseau : ${fps.toFixed(0)} images/s (minimum ${MIN_FPS} sur l'émulateur)`);

  // Une fenêtre de confirmation : le retour l'annule (comme Échap), rien n'est effacé.
  await toucherVers(page, '[data-onglet=options]', 'onglet des options au toucher', onglet, 'options');
  await toucherVers(page, '.panneau-options button.danger', '« Tout effacer » au toucher : fenêtre de confirmation', fenetre);
  await shot('3-confirmation');
  await retourVers(page, 'retour sur la confirmation : fenêtre fermée, toujours dans les options', onglet, 'options');
  const garde = (await page.evaluate(etat)).nutriments;
  check(garde >= apres, `rien n'a été effacé (${garde.toFixed(1)} nutriments)`);
  await retourVers(page, 'retour sur les options : le réseau', onglet, 'reseau');

  // Arrière-plan (bouton accueil) : la forêt est enregistrée, on la retrouve.
  await homeAndBack();
  await sleep(1500);
  const e = await page.evaluate(etat);
  if (!check(e.sauvee && e.onglet === 'reseau' && !e.titre && e.nutriments >= apres, `après un passage en arrière-plan : forêt enregistrée et retrouvée (${JSON.stringify(e)})`)) await diag('après accueil');

  // Téléphone tourné à l'horizontale : l'appli suit, la barre et les onglets restent à l'écran.
  await rotate(page, 1);
  const tenue = await page.evaluate(() => {
    const inside = (el) => { const b = el?.getBoundingClientRect(); return !!b && b.width > 0 && b.left >= -1 && b.top >= -1 && b.bottom <= innerHeight + 1; };
    return { w: innerWidth, h: innerHeight, paysage: innerWidth > innerHeight, overflow: document.documentElement.scrollWidth > innerWidth + 1, barre: inside(document.querySelector('.barre')), onglets: inside(document.querySelector('.onglets')), champignon: inside(document.querySelector('[data-testid=champignon]')) };
  });
  check(tenue.paysage && !tenue.overflow && tenue.barre && tenue.onglets && tenue.champignon, `paysage : barre, onglets et champignon à l'écran (${JSON.stringify(tenue)})`);
  await shot('4-paysage');
  await rotate(page, 0);

  // Retour depuis le réseau : l'appli se ferme (la forêt est enregistrée).
  await sleep(800);
  await back();
  await sleep(2500);
  if (!check(!(await inForeground()), "retour depuis le réseau : l'appli se ferme")) await diag('retour au réseau');
} catch (err) {
  error = err;
}
await finish(error);
