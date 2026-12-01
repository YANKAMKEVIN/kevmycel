import { describe, expect, it } from 'vitest';
import { acheterProducteur, pulser } from '../src/core/actions';
import { calculerBilan } from '../src/core/bilan';
import { jouer } from '../src/core/bot';
import { CONSIGNES, etapeGuide, suivreGuide } from '../src/core/guide';
import { sporuler } from '../src/core/prestige';
import { etat } from './aides';

describe('premier geste guidé', () => {
  it('partie neuve : la main désigne le champignon', () => {
    const e = etat();
    expect(etapeGuide(e, calculerBilan(e))).toBe('champignon');
  });
  it('après la première pulsation : la main passe à la première Hyphe, abordable', () => {
    const e = etat();
    pulser(e);
    expect(etapeGuide(e, calculerBilan(e))).toBe('hyphe');
  });
  it('Hyphe hors de prix : on continue de montrer le champignon, qui rapporte de quoi la payer', () => {
    const e = etat({ nutriments: 3 });
    pulser(e);
    expect(e.nutriments).toBeLessThan(10);
    expect(etapeGuide(e, calculerBilan(e))).toBe('champignon');
  });
  it('première Hyphe achetée : plus rien à montrer, et le guide est retenu comme terminé', () => {
    const e = etat();
    pulser(e);
    expect(suivreGuide(e, calculerBilan(e))).toBe('hyphe');
    expect(e.guideFait).toBe(false);
    expect(acheterProducteur(e, 0, 1)).toBe(1);
    expect(suivreGuide(e, calculerBilan(e))).toBeNull();
    expect(e.guideFait).toBe(true);
  });
  it('ne revient jamais : ni après une sporulation (étages à zéro), ni sans le moindre clic', () => {
    const e = etat();
    jouer(e, 3600);
    expect(e.sporulations).toBeGreaterThan(0);
    suivreGuide(e, calculerBilan(e));
    e.totalRun = 1e13;
    sporuler(e);
    expect(e.achetes.every((n) => n === 0)).toBe(true);
    expect(etapeGuide(e, calculerBilan(e))).toBeNull();
    // Même sans drapeau (vieille partie), un joueur qui a déjà sporulé n’est pas guidé.
    e.guideFait = false;
    e.stats.clics = 0;
    expect(etapeGuide(e, calculerBilan(e))).toBeNull();
  });
  it('acheter l’Hyphe sans jamais toucher le champignon termine aussi le guide', () => {
    const e = etat();
    acheterProducteur(e, 0, 1);
    expect(suivreGuide(e, calculerBilan(e))).toBeNull();
    expect(e.guideFait).toBe(true);
  });
  it('une consigne courte par étape, une règle à la fois', () => {
    expect(CONSIGNES.champignon).toMatch(/champignon/);
    expect(CONSIGNES.hyphe).toMatch(/Hyphe/);
    for (const c of Object.values(CONSIGNES)) expect(c.length).toBeLessThanOrEqual(90);
  });
});
