import { describe, expect, it } from 'vitest';
import { acheterProducteur } from '../src/core/actions';
import { rattraper } from '../src/core/horsligne';
import { Session } from '../src/session';
import { sauvegarder } from '../src/core/sauvegarde';
import { nouvelEtat } from '../src/core/etat';
import { etat, StockageMemoire } from './aides';

function reseau() {
  const e = etat({ nutriments: 1e5 });
  for (let t = 2; t >= 0; t--) acheterProducteur(e, t, Infinity);
  return e;
}

describe('absence', () => {
  it('le réseau pousse pendant l’absence, à efficacité réduite', () => {
    const e = reseau();
    const avant = e.totalTout;
    const r = rattraper(e, 3600);
    expect(r.comptees).toBe(3600);
    expect(r.efficacite).toBe(0.5);
    expect(r.gain).toBeGreaterThan(0);
    expect(e.totalTout - avant).toBeCloseTo(r.gain);
    expect(e.stats.tempsJeu).toBeCloseTo(3600, 0);
  });
  it('plafonnée à 6 h au départ, prolongée par les bienfaits', () => {
    const e = reseau();
    expect(rattraper(e, 3 * 86400).comptees).toBe(6 * 3600);
    const f = reseau();
    f.eternels.push('horloge');
    const r = rattraper(f, 3 * 86400);
    expect(r.comptees).toBe(30 * 3600);
    expect(r.efficacite).toBe(1);
  });
  it('une absence nulle ou négative ne fait rien', () => {
    const e = reseau();
    expect(rattraper(e, -50).gain).toBe(0);
    expect(rattraper(e, 0).comptees).toBe(0);
  });
  it('pas de luciole qui attend au retour', () => {
    const e = reseau();
    rattraper(e, 5 * 3600);
    expect(e.luciole.visibleJusqua).toBe(0);
    expect(e.luciole.prochaine).toBeGreaterThan(e.stats.tempsJeu);
  });
  it('la session rattrape au chargement d’après l’horodatage', () => {
    const st = new StockageMemoire();
    const e = nouvelEtat(0);
    e.quantites[0] = 100;
    e.achetes[0] = 100;
    sauvegarder(st, e, 0);
    const s = new Session(st, 2 * 3600 * 1000);
    expect(s.sourceChargement).toBe('principale');
    expect(s.absence?.comptees).toBe(7200);
    expect(s.e.nutriments).toBeGreaterThan(1000);
  });
  it('la session avance par pas fixes et sauvegarde', () => {
    const st = new StockageMemoire();
    const s = new Session(st, 0);
    s.e.quantites[0] = 1;
    s.avancer(1);
    expect(s.e.stats.tempsJeu).toBeCloseTo(1, 5);
    expect(s.sauver(1000)).toBe(true);
    expect(new Session(st, 1000).e.stats.tempsJeu).toBeCloseTo(1, 5);
  });
});
