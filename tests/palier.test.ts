import { describe, expect, it } from 'vitest';
import { calculerBilan } from '../src/core/bilan';
import { jouer, nouvelleMemoire } from '../src/core/bot';
import { NB_TIERS, PRODUCTEURS } from '../src/core/donnees/producteurs';
import { SUCCES } from '../src/core/donnees/succes';
import { multEtage, PLAFOND } from '../src/core/economie';
import { nouvelEtat } from '../src/core/etat';
import { rattraper } from '../src/core/horsligne';
import { avancerPalier } from '../src/core/palier';
import type { EtatJeu } from '../src/core/types';
import { etat, pasAPas } from './aides';

/** Un réseau complet sur les 8 étages, sans automate (aucun talent). */
function cascade(): EtatJeu {
  const e = etat();
  for (let t = 0; t < NB_TIERS; t++) {
    e.quantites[t] = 10 ** (NB_TIERS - t);
    e.achetes[t] = 12;
  }
  return e;
}

const ecart = (a: number, b: number) => Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b), 1e-300);

describe('palier exact de la cascade', () => {
  it('donne la solution exacte sur deux étages', () => {
    const e = etat();
    e.quantites[0] = 5;
    e.quantites[1] = 3;
    const b = calculerBilan(e);
    const r0 = PRODUCTEURS[0]!.taux * multEtage(e, b, 0);
    const r1 = PRODUCTEURS[1]!.taux * multEtage(e, b, 1);
    const g = avancerPalier(e, 100, b);
    expect(ecart(e.quantites[0]!, 5 + r1 * 3 * 100)).toBeLessThan(1e-12);
    expect(e.quantites[1]).toBe(3);
    expect(ecart(g, r0 * (5 * 100 + (r1 * 3 * 100 ** 2) / 2))).toBeLessThan(1e-12);
  });

  it('ne dépend pas de la longueur des paliers quand rien ne s’achète', () => {
    // Tous les succès déjà obtenus : aucun multiplicateur ne change pendant l’absence.
    const a = cascade();
    a.succes = SUCCES.map((x) => x.id);
    const b = structuredClone(a);
    rattraper(a, 3600, 1);
    rattraper(b, 3600, 2000);
    expect(ecart(a.totalTout, b.totalTout)).toBeLessThan(1e-9);
    for (let t = 0; t < NB_TIERS; t++) expect(ecart(a.quantites[t]!, b.quantites[t]!)).toBeLessThan(1e-9);
  });

  it('colle à la simulation pas à pas sur 8 étages', () => {
    const a = cascade();
    const ref = cascade();
    rattraper(a, 1800);
    pasAPas(ref, 1800, 0.01);
    expect(ecart(a.totalTout, ref.totalTout)).toBeLessThan(1e-3);
    expect(ecart(a.quantites[0]!, ref.quantites[0]!)).toBeLessThan(1e-3);
  });

  it('suit l’exposant de la Nuit sans fin', () => {
    const a = cascade();
    a.defiActif = 'nuit';
    const ref = structuredClone(a);
    rattraper(a, 1200);
    pasAPas(ref, 1200, 0.01);
    expect(ecart(a.totalTout, ref.totalTout)).toBeLessThan(1e-3);
  });

  it('suit le bonus de durée de cycle (Patience)', () => {
    const a = cascade();
    a.talents.push('germe', 'vigueur', 'patience');
    const ref = structuredClone(a);
    rattraper(a, 1800);
    pasAPas(ref, 1800, 0.01);
    expect(ecart(a.totalTout, ref.totalTout)).toBeLessThan(1e-3);
  });

  it('respecte la Monoculture : les étages supérieurs ne poussent pas', () => {
    const e = cascade();
    e.defiActif = 'monoculture';
    const avant = e.quantites[3]!;
    avancerPalier(e, 600, calculerBilan(e));
    expect(e.quantites[3]).toBe(avant);
    expect(e.quantites[2]!).toBeGreaterThan(1e6);
  });

  it('reste borné face à des quantités énormes', () => {
    const e = cascade();
    for (let t = 0; t < NB_TIERS; t++) e.quantites[t] = PLAFOND;
    const g = avancerPalier(e, 1e6, calculerBilan(e));
    expect(g).toBe(PLAFOND);
    for (const q of e.quantites) expect(Number.isFinite(q) && q <= PLAFOND).toBe(true);
  });

  it('un palier nul ou négatif ne fait rien', () => {
    const e = cascade();
    const q = [...e.quantites];
    expect(avancerPalier(e, 0, calculerBilan(e))).toBe(0);
    expect(avancerPalier(e, -5, calculerBilan(e))).toBe(0);
    expect(e.quantites).toEqual(q);
  });
});

describe('rattrapage contre simulation pas à pas, automates compris', () => {
  // Partie réelle du bot : automates d’achat actifs pendant l’absence.
  const e = nouvelEtat(0, 2024);
  jouer(e, 5 * 3600, nouvelleMemoire());

  it('écart inférieur à 2 % sur une heure d’absence en milieu de partie', () => {
    const ref = structuredClone(e);
    const a = structuredClone(e);
    pasAPas(ref, 3600);
    rattraper(a, 3600);
    const gRef = ref.totalTout - e.totalTout;
    const g = a.totalTout - e.totalTout;
    expect(gRef).toBeGreaterThan(0);
    expect(ecart(Math.log10(g), Math.log10(gRef))).toBeLessThan(1e-3);
    expect(ecart(g, gRef)).toBeLessThan(0.02);
  }, 60_000);
});
