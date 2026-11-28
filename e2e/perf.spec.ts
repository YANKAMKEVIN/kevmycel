import { expect, test } from '@playwright/test';

/**
 * Mesure de performance automatisée (Chromium) : scène de fin de partie, la plus chargée.
 * Sur le profil mobile, le processeur est ralenti 4 fois pour approcher un téléphone moyen.
 * Les chiffres sont joints au rapport et écrits dans le journal de la CI.
 */
const DUREE = 4000;

test('performance : temps de calcul par image et mémoire stable en fin de partie', async ({ page, isMobile }, info) => {
  test.setTimeout(240_000);
  await page.goto('/?test');
  await page.getByTestId('entrer').click();
  await expect(page.locator('.titre')).toHaveCount(0);
  await page.evaluate(() => window.__kevmycel.bot(20));
  await expect(page.locator('.puce.graines')).toBeVisible();

  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  if (isMobile) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  // Laisse la scène se stabiliser (caches de dégradés, réserve de particules).
  await page.waitForTimeout(1500);

  const metrique = async (): Promise<Record<string, number>> => {
    const { metrics } = await cdp.send('Performance.getMetrics');
    return Object.fromEntries(metrics.map((m) => [m.name, m.value]));
  };
  await cdp.send('HeapProfiler.collectGarbage');
  // Échantillonnage des allocations, objets déjà ramassés compris : mesure ce qui est alloué
  // par image, même si le ramasse-miettes le libère aussitôt.
  await cdp.send('HeapProfiler.startSampling', {
    samplingInterval: 4096, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true,
  });
  const avant = await metrique();
  const images = await page.evaluate((duree) => new Promise<number[]>((fin) => {
    const t: number[] = [];
    const debut = performance.now();
    const boucle = (now: number) => {
      t.push(now);
      if (now - debut < duree) requestAnimationFrame(boucle);
      else fin(t);
    };
    requestAnimationFrame(boucle);
  }), DUREE);
  const { profile } = await cdp.send('HeapProfiler.stopSampling');
  await cdp.send('HeapProfiler.collectGarbage');
  const apres = await metrique();
  const alloue = profile.samples.reduce((s, x) => s + x.size, 0) / 1024;
  if (isMobile) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });

  const ecarts = images.slice(1).map((t, i) => t - (images[i] ?? t)).sort((a, b) => a - b);
  const duree = (images.at(-1) ?? 0) - (images[0] ?? 0);
  const ips = ((images.length - 1) * 1000) / duree;
  const p95 = ecarts[Math.floor(ecarts.length * 0.95)] ?? 0;
  const script = ((apres['ScriptDuration'] ?? 0) - (avant['ScriptDuration'] ?? 0)) * 1000;
  const occupation = ((apres['TaskDuration'] ?? 0) - (avant['TaskDuration'] ?? 0)) * 1000 / duree;
  const parImage = script / Math.max(1, images.length - 1);
  const tas = ((apres['JSHeapUsedSize'] ?? 0) - (avant['JSHeapUsedSize'] ?? 0)) / 1024;
  const bilan = {
    profil: isMobile ? 'mobile, processeur ÷4' : 'ordinateur',
    imagesParSeconde: +ips.toFixed(1),
    p95ms: +p95.toFixed(1),
    scriptParImageMs: +parImage.toFixed(2),
    occupationFilPrincipal: +(occupation * 100).toFixed(1),
    croissanceTasKo: +tas.toFixed(0),
    allocationParImageKo: +(alloue / Math.max(1, images.length - 1)).toFixed(2),
  };
  process.stdout.write(`\n  [perf] ${JSON.stringify(bilan)}\n`);
  await info.attach('perf.json', { body: JSON.stringify(bilan, null, 2), contentType: 'application/json' });

  // Budgets larges : ils attrapent une régression nette (calcul par image qui s’emballe, fuite),
  // pas la variation normale d’une machine de CI partagée. Sans carte graphique, Chromium dessine
  // le canvas au processeur, et la machine est partagée : images par seconde et occupation sont
  // donc notées, pas jugées. Le calcul JavaScript par image et la mémoire, eux, le sont.
  expect(parImage).toBeLessThan(isMobile ? 24 : 8);
  // Allocations par image (avant le passage aux Path2D : environ 37 Ko, après : environ 25 Ko).
  // Le budget attrape une régression grossière, comme un tableau recréé pour chaque particule.
  expect(alloue / Math.max(1, images.length - 1)).toBeLessThan(100);
  // Après ramasse-miettes, le tas ne grossit pas pendant que la scène tourne.
  expect(tas).toBeLessThan(1024);
});
