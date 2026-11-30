import type { FullConfig } from '@playwright/test';

/**
 * Machine partagée : avant tout parcours, on vérifie que le serveur lancé sert bien Kevmycel
 * (et pas le jeu d’un autre projet qui occuperait le même port).
 */
export default async function verifierServeur(config: FullConfig): Promise<void> {
  const base = config.projects[0]?.use.baseURL;
  if (!base) throw new Error('baseURL absente de la configuration Playwright');
  const page = await fetch(base).then((r) => r.text());
  if (!/<title>Kevmycel/.test(page)) throw new Error(`Le serveur de ${base} ne sert pas Kevmycel : port occupé par un autre projet ?`);
}
