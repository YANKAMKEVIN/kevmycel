import { describe, expect, it } from 'vitest';
import { jouer, nouvelleMemoire } from '../src/core/bot';
import { DEFIS } from '../src/core/donnees/defis';
import { rattraper } from '../src/core/horsligne';
import { nouvelEtat } from '../src/core/etat';
import { deserialiser, serialiser } from '../src/core/sauvegarde';
import type { EtatJeu } from '../src/core/types';

/**
 * Campagne « vie réelle » : le bot joue par séances de 2 h, s’absente 10 h entre deux
 * (rattrapage hors ligne, automates compris), et la partie passe par la sauvegarde à chaque pause.
 * Elle prouve qu’aucune combinaison absence + prestige + épreuve ne bloque la progression,
 * et mesure la durée calendaire jusqu’à l’éveil de l’Arbre-Monde.
 */
const H = 3600;

function saine(e: EtatJeu): void {
  for (const v of [e.nutriments, e.totalTout, e.spores, e.ambre, e.graines, e.stats.tempsJeu, ...e.quantites]) {
    if (!Number.isFinite(v) || v < 0) throw new Error(`Valeur invalide à ${e.stats.tempsJeu}s : ${v}`);
  }
}

function vieReelle(graine: number): { e: EtatJeu; seances: number; calendaire: number } {
  let e = nouvelEtat(0, graine);
  const m = nouvelleMemoire();
  let seances = 0;
  let calendaire = 0;
  while (!e.fini && seances < 60) {
    jouer(e, 2 * H, m);
    calendaire += 2 * H;
    seances++;
    saine(e);
    if (e.fini) break;
    // Pause : sauvegarde, rechargement, absence.
    const relu = deserialiser(serialiser(e, 0), 0);
    if (!relu) throw new Error('Sauvegarde illisible');
    e = relu;
    rattraper(e, 10 * H);
    calendaire += 10 * H;
    saine(e);
  }
  return { e, seances, calendaire };
}

describe('campagne avec absences et rechargements', () => {
  const { e, seances, calendaire } = vieReelle(2024);

  it('ne bloque jamais : l’Arbre-Monde s’éveille malgré les absences', () => {
    expect(e.fini).toBe(true);
    expect(e.defisFinis).toHaveLength(DEFIS.length);
  });

  it('dure plusieurs jours calendaires sans dépasser les bornes du jeu', () => {
    process.stdout.write(`\n  [campagne] ${seances} séances de 2 h, ${(calendaire / 86400).toFixed(1)} jours calendaires, éveil à ${((e.stats.jalons['eveil'] ?? 0) / H).toFixed(1)} h de jeu\n`);
    expect(seances).toBeGreaterThan(5);
    // Le temps de jeu compte les absences : il ne peut pas dépasser le temps calendaire écoulé.
    expect(e.stats.jalons['eveil']).toBeLessThanOrEqual(calendaire);
    expect(calendaire).toBeGreaterThan(2 * 86400);
  });

  it('l’absence fait vraiment avancer la partie (pas seulement le jeu actif)', () => {
    const actif = seances * 2 * H;
    expect(e.stats.tempsJeu).toBeGreaterThan(actif);
  });
});
