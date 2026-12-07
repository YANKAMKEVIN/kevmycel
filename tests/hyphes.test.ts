import { describe, expect, it } from 'vitest';
import { NB_TIERS } from '../src/core/donnees/producteurs';
import { FIL_ONGLET, hasard, piedSpecimen, reseauTitre, tracerHyphe, VUE_SPECIMEN } from '../src/ui/hyphes';

/** Nombres d’un tracé SVG, dans l’ordre. */
const nombres = (d: string): number[] => (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
const depart = (d: string): [number, number] => nombres(d).slice(0, 2) as [number, number];
const arrivee = (d: string): [number, number] => nombres(d).slice(-2) as [number, number];

describe('hyphes : tracés de l’habillage', () => {
  it('le hasard est déterministe et reste dans [0, 1[', () => {
    const a = hasard(11);
    const b = hasard(11);
    for (let i = 0; i < 200; i++) {
      const x = a();
      expect(x).toBe(b());
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
    expect(hasard(1)()).not.toBe(hasard(2)());
  });

  it('un fil part de son origine et arrive exactement à sa cible', () => {
    const t = tracerHyphe({ x: 10, y: 0 }, { x: 240.4, y: 133.26 }, hasard(3), 0.2, 5);
    expect(t.d).toMatch(/^M10 0( Q[\d. -]+){4}$/);
    expect(arrivee(t.d)).toEqual([240.4, 133.3]);
    expect(t.noeuds).toHaveLength(3);
    for (const n of nombres(t.d)) expect(Number.isFinite(n)).toBe(true);
  });

  it('l’écart latéral d’un fil reste borné par son ampleur', () => {
    const t = tracerHyphe({ x: 0, y: 0 }, { x: 100, y: 0 }, hasard(5), 0.1, 6);
    const ys = nombres(t.d).filter((_, i) => i % 2 === 1);
    for (const y of ys) expect(Math.abs(y)).toBeLessThanOrEqual(10);
  });

  it('un fil de longueur nulle ne produit aucun nombre invalide', () => {
    expect(tracerHyphe({ x: 5, y: 5 }, { x: 5, y: 5 }, hasard(1)).d).not.toMatch(/NaN|Infinity/);
  });

  it('le pied du spécimen suit le dessin ajusté, centré et posé en bas de sa boîte', () => {
    // Boîte plus large que le dessin : il est centré.
    const large = piedSpecimen({ left: 20, top: 100, width: VUE_SPECIMEN.largeur * 2, height: VUE_SPECIMEN.hauteur });
    expect(large.x).toBeCloseTo(20 + VUE_SPECIMEN.largeur / 2 + VUE_SPECIMEN.pied);
    expect(large.y).toBe(100 + VUE_SPECIMEN.hauteur);
    // Boîte plus étroite : il est réduit.
    const etroite = piedSpecimen({ left: 0, top: 0, width: VUE_SPECIMEN.largeur / 2, height: 900 });
    expect(etroite.x).toBeCloseTo(VUE_SPECIMEN.pied / 2);
  });

  it.each([[390, 354], [360, 269], [1440, 324], [844, 156]])('réseau du titre %i × %i : un seul fil vers le bouton, tout dans le sol', (l, h) => {
    const origine = { x: l * 0.6, y: 0 };
    const cible = { x: l * 0.2, y: h * 0.42 };
    const reseau = reseauTitre(l, h, origine, cible);
    const vers = reseau.filter((f) => f.role === 'vers');
    expect(vers).toHaveLength(1);
    expect(depart(vers[0]?.d ?? '')).toEqual([Math.round(origine.x * 10) / 10, 0]);
    expect(arrivee(vers[0]?.d ?? '')).toEqual([Math.round(cible.x * 10) / 10, Math.round(cible.y * 10) / 10]);
    expect(reseau.filter((f) => f.role === 'libre').length).toBeGreaterThanOrEqual(7);
    expect(reseau.some((f) => f.role === 'rameau')).toBe(true);
    for (const f of reseau) {
      expect(f.d).not.toMatch(/NaN|Infinity/);
      expect(f.bout.x).toBeGreaterThanOrEqual(0);
      expect(f.bout.x).toBeLessThanOrEqual(l);
      expect(f.bout.y).toBeGreaterThanOrEqual(0);
      expect(f.bout.y).toBeLessThanOrEqual(h);
    }
    // Même mise en page, même réseau : rien ne saute d’une visite à l’autre.
    expect(reseauTitre(l, h, origine, cible)).toEqual(reseau);
  });

  it('le fil d’un onglet descend du tronc (en haut) et reste dans sa boîte', () => {
    expect(depart(FIL_ONGLET)[1]).toBe(0);
    for (const n of nombres(FIL_ONGLET)) {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThanOrEqual(100);
    }
  });
});

describe('planche : légendes', () => {
  it('chaque étage a son nom latin, tous différents', async () => {
    // `planche.ts` ne touche au DOM que dans ses fonctions : ses légendes se lisent sans navigateur.
    const { LEGENDES_SPECIMEN, NOMS_LATINS } = await import('../src/ui/planche');
    expect(NOMS_LATINS).toHaveLength(NB_TIERS);
    expect(new Set(NOMS_LATINS).size).toBe(NB_TIERS);
    for (const nom of NOMS_LATINS) expect(nom).toMatch(/^[A-Z][a-z]+ [a-z]+$/);
    expect(LEGENDES_SPECIMEN).toHaveLength(3);
  });
});
