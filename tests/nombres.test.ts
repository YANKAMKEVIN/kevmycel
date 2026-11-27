import { describe, expect, it } from 'vitest';
import { formater, formaterDuree, formaterMult, maxAbordable, sommeGeo } from '../src/core/nombres';

describe('formatage', () => {
  it('petits nombres', () => {
    expect(formater(0)).toBe('0');
    expect(formater(7)).toBe('7');
    expect(formater(2.5)).toBe('2,5');
    expect(formater(0.25)).toBe('0,25');
    expect(formater(999)).toBe('999');
  });
  it('suffixes français', () => {
    expect(formater(1234)).toBe('1,23 k');
    expect(formater(12_345_678)).toBe('12,34 M');
    expect(formater(3e9)).toBe('3,00 Md');
    expect(formater(4.5e12)).toBe('4,50 Bn');
  });
  it('bascule en scientifique au-delà des suffixes ou sur demande', () => {
    expect(formater(1.5e80)).toBe('1,50e80');
    expect(formater(1234, 'scientifique')).toBe('1,23e3');
  });
  it('valeurs extrêmes', () => {
    expect(formater(Infinity)).toBe('∞');
    expect(formater(NaN)).toBe('0');
    expect(formater(-1500)).toBe('-1,50 k');
  });
  it('n’arrondit jamais vers le haut (on ne promet pas ce qu’on n’a pas)', () => {
    expect(formater(1999)).toBe('1,99 k');
  });
  it('durées', () => {
    expect(formaterDuree(0.5)).toBe('instantané');
    expect(formaterDuree(45)).toBe('45 s');
    expect(formaterDuree(125)).toBe('2 min 5 s');
    expect(formaterDuree(3 * 3600 + 120)).toBe('3 h 2 min');
    expect(formaterDuree(3 * 86400)).toBe('3 j 0 h');
    expect(formaterDuree(-1)).toBe('—');
  });
  it('multiplicateurs', () => {
    expect(formaterMult(2)).toBe('×2,00');
    expect(formaterMult(25000)).toBe('×25,00 k');
  });
});

describe('suites géométriques', () => {
  it('somme', () => {
    expect(sommeGeo(10, 2, 3)).toBe(70);
    expect(sommeGeo(10, 1, 3)).toBe(30);
    expect(sommeGeo(10, 2, 0)).toBe(0);
  });
  it('maxAbordable est cohérent avec la somme', () => {
    for (const [budget, p, r] of [[1000, 10, 1.5], [1e9, 3, 2.2], [55, 10, 1], [5, 10, 2]] as const) {
      const k = maxAbordable(budget, p, r);
      expect(sommeGeo(p, r, k)).toBeLessThanOrEqual(budget * (1 + 1e-9));
      expect(sommeGeo(p, r, k + 1)).toBeGreaterThan(budget);
    }
  });
});
