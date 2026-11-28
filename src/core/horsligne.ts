import { gagner } from './actions';
import { calculerBilan } from './bilan';
import { automatiser, compterTemps, type Evenement, verifier } from './moteur';
import { avancerPalier } from './palier';
import type { EtatJeu } from './types';

export interface RapportAbsence {
  secondes: number;
  comptees: number;
  efficacite: number;
  gain: number;
}

/** Nombre maximal de paliers d’un rattrapage (un palier = cascade exacte, puis automates). */
export const PALIERS_MAX = 2000;

const evenementsIgnores: Evenement[] = [];

/**
 * Rattrape une absence par paliers, à l’efficacité réduite : sur chaque palier la cascade
 * d’étages est résolue exactement (voir `avancerPalier`), puis les automates achètent.
 * Les lucioles, elles, ne viennent pas pendant l’absence.
 */
export function rattraper(e: EtatJeu, secondes: number, paliersMax = PALIERS_MAX): RapportAbsence {
  const b0 = calculerBilan(e);
  const plafond = b0.horsLigneHeures * 3600;
  const comptees = Math.max(0, Math.min(secondes, plafond));
  const avant = e.totalTout;
  if (comptees < 1) return { secondes, comptees: 0, efficacite: b0.horsLigneEff, gain: 0 };
  const pasN = Math.min(paliersMax, Math.ceil(comptees));
  const dt = comptees / pasN;
  const prochaine = e.luciole.prochaine;
  for (let i = 0; i < pasN; i++) {
    const b = calculerBilan(e);
    const joue = dt * b.horsLigneEff;
    gagner(e, avancerPalier(e, joue, b));
    evenementsIgnores.length = 0;
    compterTemps(e, joue, b, evenementsIgnores);
    automatiser(e, b);
    if (i % 20 === 0) verifier(e);
  }
  verifier(e);
  // Les secondes non jouées comptent quand même dans le temps de jeu.
  e.stats.tempsJeu += comptees * (1 - b0.horsLigneEff);
  e.luciole.visibleJusqua = 0;
  e.luciole.prochaine = Math.max(prochaine, e.stats.tempsJeu + 20);
  return { secondes, comptees, efficacite: b0.horsLigneEff, gain: e.totalTout - avant };
}
