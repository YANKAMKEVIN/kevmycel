import { describe, expect, it } from 'vitest';
import { nouvelEtat, VERSION_SAUVEGARDE } from '../src/core/etat';
import { CLE, CLE_SECOURS, sauvegarder, serialiser } from '../src/core/sauvegarde';
import type { EtatJeu } from '../src/core/types';
import { Session } from '../src/session';
import { StockageMemoire, StockageQuota } from './aides';

const H = 3600 * 1000;

function sauvegardeAvecReseau(st: StockageMemoire, t: number): void {
  const e = nouvelEtat(t);
  e.quantites[0] = 100;
  e.achetes[0] = 100;
  sauvegarder(st, e, t);
}

function valeursSaines(e: EtatJeu): void {
  for (const v of [e.nutriments, e.totalTout, e.stats.tempsJeu, e.horodatage, ...e.quantites]) {
    expect(Number.isFinite(v), String(v)).toBe(true);
    expect(v).toBeGreaterThanOrEqual(0);
  }
}

describe('session : absences et horloge', () => {
  it('horloge reculée au chargement : aucun gain, aucune valeur invalide', () => {
    const st = new StockageMemoire();
    sauvegardeAvecReseau(st, 10 * H);
    const s = new Session(st, 2 * H);
    expect(s.absence).toBeNull();
    expect(s.e.horodatage).toBe(2 * H);
    valeursSaines(s.e);
  });

  it('une absence n’est jamais rattrapée deux fois, même si la page est tuée tout de suite', () => {
    const st = new StockageMemoire();
    sauvegardeAvecReseau(st, 0);
    const premiere = new Session(st, 3 * H);
    expect(premiere.absence?.comptees).toBe(3 * 3600);
    // Aucune sauvegarde automatique n’a eu lieu : on recharge une seconde plus tard.
    const seconde = new Session(st, 3 * H + 1000);
    expect(seconde.absence).toBeNull();
    expect(seconde.e.nutriments).toBeCloseTo(premiere.e.nutriments, 0);
  });

  it('très longue absence (un an) : plafonnée, sans débordement', () => {
    const st = new StockageMemoire();
    sauvegardeAvecReseau(st, 0);
    const s = new Session(st, 365 * 24 * H);
    expect(s.absence?.comptees).toBe(6 * 3600);
    valeursSaines(s.e);
  });

  it('onglet caché longtemps : rattrapage hors ligne puis horodatage à jour', () => {
    const st = new StockageMemoire();
    const s = new Session(st, 0);
    s.e.quantites[0] = 50;
    s.cacher(0);
    const r = s.reprendre(2 * H);
    expect(r?.comptees).toBe(7200);
    expect(r?.gain).toBeGreaterThan(0);
    expect(s.e.horodatage).toBe(2 * H);
    // Un rechargement juste après ne rattrape pas la même absence.
    expect(new Session(st, 2 * H + 500).absence).toBeNull();
  });

  it('onglet caché peu de temps : le temps est rejoué normalement, sans rapport d’absence', () => {
    const s = new Session(new StockageMemoire(), 0);
    s.e.quantites[0] = 1;
    s.cacher(0);
    expect(s.reprendre(30_000)).toBeNull();
    expect(s.e.stats.tempsJeu).toBeCloseTo(30, 1);
  });

  it('horloge reculée pendant que l’onglet est caché : rien ne se passe', () => {
    const s = new Session(new StockageMemoire(), 5 * H);
    s.e.quantites[0] = 10;
    const avant = s.e.nutriments;
    s.cacher(5 * H);
    expect(s.reprendre(1 * H)).toBeNull();
    expect(s.e.nutriments).toBe(avant);
    expect(s.e.stats.tempsJeu).toBe(0);
  });

  it('reprendre sans avoir été caché ne fait rien', () => {
    const s = new Session(new StockageMemoire(), 0);
    expect(s.reprendre(10 * H)).toBeNull();
    expect(s.e.stats.tempsJeu).toBe(0);
  });

  it('un pas de temps négatif ou NaN est ignoré', () => {
    const s = new Session(null, 0);
    s.e.quantites[0] = 1;
    s.avancer(-3);
    s.avancer(Number.NaN);
    expect(s.e.stats.tempsJeu).toBe(0);
    valeursSaines(s.e);
  });
});

describe('session : stockage indisponible ou plein', () => {
  it('sans stockage : la partie démarre et l’échec est signalé une seule fois', () => {
    const s = new Session(null, 0);
    let alertes = 0;
    s.surEchecSauvegarde = () => alertes++;
    expect(s.sourceChargement).toBe('nouvelle');
    expect(s.sauver()).toBe(false);
    expect(s.sauver()).toBe(false);
    expect(alertes).toBe(1);
    expect(s.sauvegardeOk).toBe(false);
  });

  it('stockage qui se remplit puis se libère : alerte, puis retour à la normale', () => {
    const st = new StockageQuota(1e9);
    const s = new Session(st, 0);
    let alertes = 0;
    s.surEchecSauvegarde = () => alertes++;
    expect(s.sauver(0)).toBe(true);
    Object.assign(st, { limite: 10 });
    expect(s.sauver(1)).toBe(false);
    Object.assign(st, { limite: 1e9 });
    expect(s.sauver(2)).toBe(true);
    expect(s.sauvegardeOk).toBe(true);
    expect(alertes).toBe(1);
  });

  it('stockage qui lève une exception à la lecture : nouvelle partie, pas de plantage', () => {
    const casse = { getItem: () => { throw new Error('SecurityError'); }, setItem: () => undefined, removeItem: () => undefined };
    const s = new Session(casse, 0);
    expect(s.sourceChargement).toBe('nouvelle');
  });

  it('partie d’une version plus récente (vieille page en cache) : chargée mais jamais écrasée', () => {
    const st = new StockageMemoire();
    const e = nouvelEtat(0);
    e.nutriments = 1234;
    const env = JSON.parse(serialiser(e, 0)) as { v: number };
    env.v = VERSION_SAUVEGARDE + 1;
    const futur = JSON.stringify(env);
    st.setItem(CLE, futur);
    const s = new Session(st, 2 * H);
    let alertes = 0;
    s.surEchecSauvegarde = () => alertes++;
    expect(s.versionFuture).toBe(true);
    expect(s.e.nutriments).toBeGreaterThanOrEqual(1234);
    expect(s.sauver()).toBe(false);
    s.avancer(20);
    s.cacher(3 * H);
    expect(st.getItem(CLE)).toBe(futur);
    expect(st.getItem(CLE_SECOURS)).toBeNull();
    // Ce n’est pas un stockage plein : pas d’alerte trompeuse.
    expect(alertes).toBe(0);
  });

  it('partie de la version actuelle : sauvegardée normalement', () => {
    const st = new StockageMemoire();
    sauvegarder(st, nouvelEtat(0), 0);
    const s = new Session(st, 1000);
    expect(s.versionFuture).toBe(false);
    expect(s.sauver(2000)).toBe(true);
  });
});
