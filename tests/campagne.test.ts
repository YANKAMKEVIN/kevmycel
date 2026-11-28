import { describe, expect, it } from 'vitest';
import { jouer, nouvelleMemoire } from '../src/core/bot';
import { DEFIS } from '../src/core/donnees/defis';
import { nouvelEtat } from '../src/core/etat';
import type { EtatJeu } from '../src/core/types';

/**
 * La campagne : le bot joue une partie entière, de la première Hyphe à l’éveil de l’Arbre-Monde.
 * Ces bornes protègent la durée de vie du jeu : un réglage qui raccourcit ou casse la progression fait échouer la CI.
 */
const H = 3600;

function partie(graine: number): EtatJeu {
  const e = nouvelEtat(0, graine);
  const m = nouvelleMemoire();
  for (let i = 0; i < 60 * 4 && !e.fini; i++) {
    jouer(e, 900, m);
    for (const v of [e.nutriments, e.totalTout, e.spores, e.ambre, e.graines, ...e.quantites]) {
      if (!Number.isFinite(v) || v < 0) throw new Error(`Valeur invalide à ${e.stats.tempsJeu}s : ${v}`);
    }
  }
  return e;
}

describe('campagne complète du bot', () => {
  const e = partie(12345);
  const j = e.stats.jalons;

  it('va jusqu’à la fin : l’Arbre-Monde s’éveille', () => {
    const h = (k: string) => `${((j[k] ?? 0) / H).toFixed(2)} h`;
    process.stdout.write(`\n  [bot] spore ${h('sporulation')} · floraison ${h('floraison')} · renouveau ${h('renouveau')} · éveil ${h('eveil')}\n`);
    expect(e.fini).toBe(true);
    expect(e.defisFinis).toHaveLength(DEFIS.length);
  });

  it('dure un vrai jeu long : entre 20 h et 40 h de jeu parfait', () => {
    expect(j['eveil']).toBeGreaterThan(20 * H);
    expect(j['eveil']).toBeLessThan(40 * H);
  });

  it('chaque couche arrive à son heure', () => {
    expect(j['sporulation']).toBeGreaterThan(8 * 60);
    expect(j['sporulation']).toBeLessThan(25 * 60);
    expect(j['floraison']).toBeGreaterThan(1.5 * H);
    expect(j['floraison']).toBeLessThan(5 * H);
    expect(j['renouveau']).toBeGreaterThan(6 * H);
    expect(j['renouveau']).toBeLessThan(16 * H);
  });

  it('les épreuves s’étalent sur la partie au lieu de tomber d’un coup', () => {
    const t = DEFIS.map((d) => j[`defi:${d.id}`] ?? 0);
    expect(Math.min(...t)).toBeGreaterThan(j['floraison'] ?? 0);
    expect(Math.max(...t) - Math.min(...t)).toBeGreaterThan(1.5 * H);
  });

  it('le dernier tiers du jeu reste substantiel après le premier Renouveau', () => {
    expect((j['eveil'] ?? 0) - (j['renouveau'] ?? 0)).toBeGreaterThan(8 * H);
  });

  it('presque tous les succès sont obtenus', () => {
    expect(e.succes.length).toBeGreaterThanOrEqual(38);
  });

  it('est déterministe : même graine, même partie', () => {
    const a = nouvelEtat(0, 99);
    const b = nouvelEtat(0, 99);
    jouer(a, 2 * H);
    jouer(b, 2 * H);
    expect(a).toEqual(b);
  });

  it('une autre graine finit aussi', () => {
    const autre = partie(777);
    expect(autre.fini).toBe(true);
    expect(autre.stats.jalons['eveil']).toBeLessThan(40 * H);
  });
});
