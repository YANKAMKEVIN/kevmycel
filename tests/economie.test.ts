import { describe, expect, it } from 'vitest';
import { acheterProducteur } from '../src/core/actions';
import { calculerBilan, effetsActifs } from '../src/core/bilan';
import { PRODUCTEURS, SEUIL_EPUISEMENT } from '../src/core/donnees/producteurs';
import { borner, devis, etageInterdit, gainClic, multEtage, nps, PLAFOND, prix, productions } from '../src/core/economie';
import { avancer } from '../src/core/moteur';
import { etat } from './aides';

describe('prix', () => {
  it('le premier exemplaire coûte le prix de base puis augmente géométriquement', () => {
    const e = etat();
    const b = calculerBilan(e);
    expect(prix(b, 0, 0)).toBe(PRODUCTEURS[0]!.cout);
    expect(prix(b, 0, 1) / prix(b, 0, 0)).toBeCloseTo(PRODUCTEURS[0]!.croissance);
  });
  it('le sol s’épuise : au-delà du seuil, les prix montent plus vite', () => {
    const b = calculerBilan(etat());
    let n = 0;
    while (prix(b, 0, n) < SEUIL_EPUISEMENT) n++;
    const r1 = prix(b, 0, n - 1) / prix(b, 0, n - 2);
    const r2 = prix(b, 0, n + 2) / prix(b, 0, n + 1);
    expect(r2).toBeGreaterThan(r1);
  });
  it('le devis « max » ne dépasse jamais le budget et correspond à l’achat réel', () => {
    for (const budget of [5, 10, 999, 1e7, 1e30, 1e60]) {
      const e = etat({ nutriments: budget });
      const b = calculerBilan(e);
      for (let t = 0; t < 8; t++) {
        const d = devis(e, b, t, Infinity);
        expect(d.cout).toBeLessThanOrEqual(budget * (1 + 1e-9));
        if (d.nombre > 0) expect(d.cout + prix(b, t, d.nombre)).toBeGreaterThan(budget * (1 - 1e-9));
      }
    }
  });
  it('acheter retire exactement le coût annoncé', () => {
    const e = etat({ nutriments: 1e7 });
    const b = calculerBilan(e);
    const d = devis(e, b, 1, 10);
    expect(acheterProducteur(e, 1, 10, b)).toBe(10);
    expect(e.nutriments).toBeCloseTo(1e7 - d.cout);
    expect(e.achetes[1]).toBe(10);
    expect(e.quantites[1]).toBe(10);
  });
  it('un achat impossible ne change rien', () => {
    const e = etat({ nutriments: 5 });
    expect(acheterProducteur(e, 0, 1)).toBe(0);
    expect(e.nutriments).toBe(5);
  });
});

describe('production', () => {
  it('rien ne pousse sans étage', () => {
    const e = etat();
    expect(nps(e, calculerBilan(e))).toBe(0);
  });
  it('chaque étage nourrit celui du dessous', () => {
    const e = etat();
    e.quantites[2] = 10;
    avancer(e, 10);
    expect(e.quantites[1]).toBeGreaterThan(0);
    expect(e.quantites[0]).toBe(0);
    avancer(e, 10);
    expect(e.quantites[0]).toBeGreaterThan(0);
  });
  it('tous les 10 achats, la production de l’étage double', () => {
    const e = etat();
    const b = calculerBilan(e);
    e.achetes[0] = 9;
    const avant = multEtage(e, b, 0);
    e.achetes[0] = 10;
    expect(multEtage(e, b, 0) / avant).toBeCloseTo(2);
  });
  it('un bonus « toute la production » ne s’applique qu’une fois, pas à chaque étage', () => {
    const e = etat();
    e.quantites = [1, 1, 1, 1, 1, 1, 1, 1];
    const b0 = calculerBilan(e);
    const p0 = productions(e, b0);
    e.ameliorations.push('humus');
    const b1 = calculerBilan(e);
    expect(productions(e, b1)).toEqual(p0);
    expect(nps(e, b1) / nps(e, b0)).toBeCloseTo(2);
  });
  it('les spores donnent un bonus, sauf dans le Brouillard', () => {
    const e = etat();
    e.quantites[0] = 10;
    const base = nps(e, calculerBilan(e));
    e.spores = 100;
    expect(nps(e, calculerBilan(e))).toBeCloseTo(base * 3);
    e.defiActif = 'brouillard';
    expect(nps(e, calculerBilan(e))).toBeCloseTo(base);
  });
  it('la monoculture interdit les étages supérieurs', () => {
    const e = etat({ defiActif: 'monoculture', nutriments: 1e30 });
    expect(etageInterdit(e, 3)).toBe(false);
    expect(etageInterdit(e, 4)).toBe(true);
    expect(acheterProducteur(e, 5, 1)).toBe(0);
  });
  it('l’hiver coupe les pulsations', () => {
    const e = etat();
    expect(gainClic(e, calculerBilan(e))).toBe(1);
    e.defiActif = 'hiver';
    expect(gainClic(e, calculerBilan(e))).toBe(0);
  });
  it('les nombres restent finis', () => {
    expect(borner(Infinity)).toBe(PLAFOND);
    expect(borner(NaN)).toBe(0);
    expect(borner(-5)).toBe(0);
    const e = etat();
    e.quantites = new Array(8).fill(1e200);
    e.achetes = new Array(8).fill(2000);
    avancer(e, 1e6);
    expect(Number.isFinite(e.nutriments)).toBe(true);
    expect(e.nutriments).toBeLessThanOrEqual(PLAFOND);
  });
  it('les effets des améliorations sont scellés pendant Racines nues', () => {
    const e = etat({ ameliorations: ['humus'] });
    expect(effetsActifs(e)).toHaveLength(1);
    e.defiActif = 'racinesNues';
    expect(effetsActifs(e)).toHaveLength(0);
  });
});
