import { calculerBilan } from './bilan';
import { automatiser, avancer, verifier } from './moteur';
import type { EtatJeu } from './types';

export interface RapportAbsence {
  secondes: number;
  comptees: number;
  efficacite: number;
  gain: number;
}

/**
 * Rattrape une absence : simule jusqu’à 2 000 pas réguliers, à l’efficacité réduite.
 * Les automates tournent ; les lucioles, elles, ne viennent pas pendant l’absence.
 */
export function rattraper(e: EtatJeu, secondes: number): RapportAbsence {
  const b0 = calculerBilan(e);
  const plafond = b0.horsLigneHeures * 3600;
  const comptees = Math.max(0, Math.min(secondes, plafond));
  const avant = e.totalTout;
  if (comptees < 1) return { secondes, comptees: 0, efficacite: b0.horsLigneEff, gain: 0 };
  const pasN = Math.min(2000, Math.ceil(comptees));
  const dt = comptees / pasN;
  const prochaine = e.luciole.prochaine;
  for (let i = 0; i < pasN; i++) {
    const b = calculerBilan(e);
    avancer(e, dt * b.horsLigneEff, b);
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
