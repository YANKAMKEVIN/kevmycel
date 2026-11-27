import { describe, expect, it } from 'vitest';
import { AMBRE } from '../src/core/donnees/ambre';
import { AMELIORATIONS } from '../src/core/donnees/ameliorations';
import { DEFIS } from '../src/core/donnees/defis';
import { ETERNELS } from '../src/core/donnees/eternels';
import { NB_TIERS, PRODUCTEURS } from '../src/core/donnees/producteurs';
import { SUCCES } from '../src/core/donnees/succes';
import { TALENTS } from '../src/core/donnees/talents';

const uniques = (ids: string[]) => new Set(ids).size === ids.length;

describe('contenu du jeu', () => {
  it('huit étages, de plus en plus chers', () => {
    expect(NB_TIERS).toBe(8);
    for (let i = 1; i < NB_TIERS; i++) {
      expect(PRODUCTEURS[i]!.cout).toBeGreaterThan(PRODUCTEURS[i - 1]!.cout);
      expect(PRODUCTEURS[i]!.croissance).toBeGreaterThan(PRODUCTEURS[i - 1]!.croissance);
    }
  });
  it('identifiants uniques partout', () => {
    expect(uniques(AMELIORATIONS.map((a) => a.id))).toBe(true);
    expect(uniques(TALENTS.map((a) => a.id))).toBe(true);
    expect(uniques(AMBRE.map((a) => a.id))).toBe(true);
    expect(uniques(ETERNELS.map((a) => a.id))).toBe(true);
    expect(uniques(SUCCES.map((a) => a.id))).toBe(true);
    expect(uniques(DEFIS.map((a) => a.id))).toBe(true);
  });
  it('quantité de contenu attendue pour un jeu long', () => {
    expect(AMELIORATIONS.length).toBeGreaterThanOrEqual(35);
    expect(TALENTS.length).toBe(21);
    expect(DEFIS.length).toBe(8);
    expect(SUCCES.length).toBeGreaterThanOrEqual(40);
  });
  it('textes non vides, sans placeholder', () => {
    for (const x of [...AMELIORATIONS, ...TALENTS, ...AMBRE, ...ETERNELS, ...SUCCES, ...DEFIS]) {
      expect(x.nom.trim().length).toBeGreaterThan(2);
      expect(x.texte.trim().length).toBeGreaterThan(5);
      expect(`${x.nom} ${x.texte}`).not.toMatch(/TODO|undefined|NaN/);
    }
  });
  it('l’arbre des spores est connexe, sans cycle, et tient dans sa grille', () => {
    const ids = new Set(TALENTS.map((t) => t.id));
    for (const t of TALENTS) {
      for (const p of t.parents) {
        expect(ids.has(p)).toBe(true);
        expect(TALENTS.find((x) => x.id === p)!.ligne).toBeLessThan(t.ligne);
      }
      expect(t.col).toBeGreaterThanOrEqual(0);
      expect(t.col).toBeLessThan(5);
      expect(t.ligne).toBeLessThan(8);
    }
    expect(TALENTS.filter((t) => t.parents.length === 0)).toHaveLength(1);
    const positions = TALENTS.map((t) => `${t.col},${t.ligne}`);
    expect(uniques(positions)).toBe(true);
  });
  it('les épreuves sont de plus en plus exigeantes', () => {
    for (let i = 1; i < DEFIS.length; i++) expect(DEFIS[i]!.objectif).toBeGreaterThan(DEFIS[i - 1]!.objectif);
  });
  it('les améliorations sont triées par prix et ciblent des étages valides', () => {
    for (let i = 1; i < AMELIORATIONS.length; i++) expect(AMELIORATIONS[i]!.cout).toBeGreaterThanOrEqual(AMELIORATIONS[i - 1]!.cout);
    for (const a of AMELIORATIONS) for (const f of a.effets) if ('tier' in f) expect(f.tier).toBeLessThan(NB_TIERS);
  });
  it('l’éveil final existe et exige les 8 épreuves', () => {
    const eveil = ETERNELS.find((x) => x.effets.some((f) => f.type === 'eveil'));
    expect(eveil?.requiertDefis).toBe(8);
    expect(eveil?.cout).toBeGreaterThan(Math.max(...ETERNELS.filter((x) => x !== eveil).map((x) => x.cout)));
  });
});
