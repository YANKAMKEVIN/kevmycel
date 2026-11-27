import { describe, expect, it } from 'vitest';
import { calculerBilan } from '../src/core/bilan';
import { DEFIS } from '../src/core/donnees/defis';
import { EQ } from '../src/core/equilibrage';
import { automatiser, verifier } from '../src/core/moteur';
import {
  defiReussi, entrerDefi, epreuveVisible, fleurir, gainAmbre, gainGraines, gainSpores, nbEpreuvesVisibles, quitterDefi, renaitre, sporuler,
} from '../src/core/prestige';
import { etat } from './aides';

describe('sporulation', () => {
  it('rien avant le seuil, puis une spore', () => {
    expect(gainSpores(etat({ totalRun: EQ.seuilSpore * 0.99 }))).toBe(0);
    expect(gainSpores(etat({ totalRun: EQ.seuilSpore }))).toBe(1);
  });
  it('le gain croît avec la récolte du cycle', () => {
    const a = gainSpores(etat({ totalRun: EQ.seuilSpore * 1e8 }));
    const b = gainSpores(etat({ totalRun: EQ.seuilSpore * 1e16 }));
    expect(b).toBeGreaterThan(a);
    expect(a).toBeGreaterThan(1);
  });
  it('remet le cycle à zéro et garde les spores, les talents et les totaux', () => {
    const e = etat({ totalRun: EQ.seuilSpore * 1e8, totalTout: EQ.seuilSpore * 1e8, nutriments: 1e20, talents: ['germe'], ameliorations: ['humus'] });
    e.achetes[0] = 50;
    e.quantites[0] = 500;
    const g = sporuler(e);
    expect(g).toBeGreaterThan(0);
    expect(e.spores).toBe(g);
    expect(e.sporulations).toBe(1);
    expect(e.achetes[0]).toBe(0);
    expect(e.quantites[0]).toBe(0);
    expect(e.totalRun).toBe(0);
    expect(e.ameliorations).toEqual([]);
    expect(e.talents).toEqual(['germe']);
    expect(e.totalTout).toBe(EQ.seuilSpore * 1e8);
    expect(e.stats.jalons['sporulation']).toBeDefined();
  });
  it('les Gardiennes de l’humus gardent les savoirs, la Mémoire du sol donne un départ', () => {
    const e = etat({ totalRun: EQ.seuilSpore, ameliorations: ['humus'], talents: ['germe', 'memoire'] });
    e.niveauxAmbre['garde'] = 1;
    sporuler(e);
    expect(e.ameliorations).toEqual(['humus']);
    expect(e.nutriments).toBe(1010);
  });
  it('refusée sans gain', () => {
    const e = etat({ totalRun: 5 });
    expect(sporuler(e)).toBe(0);
    expect(e.sporulations).toBe(0);
  });
});

describe('floraison', () => {
  it('transforme spores et talents en ambre', () => {
    const e = etat({ totalFloraison: EQ.seuilAmbre * 1e20, spores: 5000, talents: ['germe'], sporulations: 30 });
    const g = gainAmbre(e);
    expect(g).toBeGreaterThan(1);
    expect(fleurir(e)).toBe(g);
    expect(e.ambre).toBe(g);
    expect(e.spores).toBe(0);
    expect(e.talents).toEqual([]);
    expect(e.totalFloraison).toBe(0);
    expect(e.floraisons).toBe(1);
  });
  it('le Souvenir des spores garde l’arbre', () => {
    const e = etat({ totalFloraison: EQ.seuilAmbre, talents: ['germe'], eternels: ['souvenir'] });
    fleurir(e);
    expect(e.talents).toEqual(['germe']);
  });
  it('dévoile une épreuve par Floraison', () => {
    const e = etat();
    expect(nbEpreuvesVisibles(e)).toBe(0);
    e.floraisons = 3;
    expect(nbEpreuvesVisibles(e)).toBe(3);
    expect(epreuveVisible(e, DEFIS[2]!.id)).toBe(true);
    expect(epreuveVisible(e, DEFIS[3]!.id)).toBe(false);
    e.renouveaux = 1;
    expect(nbEpreuvesVisibles(e)).toBe(8);
  });
});

describe('renouveau', () => {
  it('efface ambre et spores, garde graines, éternels et épreuves', () => {
    const e = etat({ totalRenouveau: EQ.seuilGraine * 1e30, ambre: 1e6, spores: 1e9, eternels: ['racines'], defisFinis: ['secheresse'], ameliorations: ['humus'] });
    e.niveauxAmbre['seve'] = 10;
    const g = gainGraines(e);
    expect(renaitre(e)).toBe(g);
    expect(e.graines).toBe(g);
    expect(e.ambre).toBe(0);
    expect(e.niveauxAmbre).toEqual({});
    expect(e.spores).toBe(0);
    expect(e.ameliorations).toEqual([]);
    expect(e.eternels).toEqual(['racines']);
    expect(e.defisFinis).toEqual(['secheresse']);
  });
});

describe('épreuves', () => {
  it('entrer sacrifie le cycle ; abandonner ne rapporte rien', () => {
    const e = etat({ floraisons: 1, totalRun: 1e20, nutriments: 1e20 });
    expect(entrerDefi(e, 'monoculture')).toBe(false);
    expect(entrerDefi(e, 'secheresse')).toBe(true);
    expect(e.totalRun).toBe(0);
    expect(entrerDefi(e, 'secheresse')).toBe(false);
    quitterDefi(e);
    expect(e.defiActif).toBeNull();
    expect(e.defisFinis).toEqual([]);
  });
  it('atteindre l’objectif accorde la récompense et termine l’épreuve', () => {
    const e = etat({ floraisons: 1 });
    entrerDefi(e, 'secheresse');
    e.totalRun = DEFIS[0]!.objectif;
    expect(defiReussi(e)).toBe(true);
    const ev = verifier(e);
    expect(ev).toContainEqual({ type: 'defi', id: 'secheresse' });
    expect(e.defisFinis).toEqual(['secheresse']);
    expect(e.defiActif).toBeNull();
    expect(calculerBilan(e).multTier[0]).toBe(50);
  });
  it('on ne peut pas fleurir automatiquement pendant une épreuve', () => {
    const e = etat({ floraisons: 1, eternels: ['fleuraison'], totalFloraison: EQ.seuilAmbre * 1e10 });
    e.options.autos.floraison = true;
    entrerDefi(e, 'secheresse');
    automatiser(e);
    expect(e.floraisons).toBe(1);
  });
});
