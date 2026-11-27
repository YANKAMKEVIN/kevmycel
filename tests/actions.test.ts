import { describe, expect, it } from 'vitest';
import {
  acheterAmbre, acheterAmelioration, acheterEternel, acheterTalent, acheterTousTalents, acheterToutesAmeliorations,
  ameliorationVisible, attraperLuciole, coutAmbre, pulser,
} from '../src/core/actions';
import { calculerBilan } from '../src/core/bilan';
import { AMBRE_PAR_ID } from '../src/core/donnees/ambre';
import { AMELIORATION_PAR_ID } from '../src/core/donnees/ameliorations';
import { DEFIS } from '../src/core/donnees/defis';
import { avancer } from '../src/core/moteur';
import { etat } from './aides';

describe('pulsations', () => {
  it('rapportent des nutriments et comptent dans les totaux', () => {
    const e = etat();
    expect(pulser(e)).toBe(1);
    expect(e.nutriments).toBe(11);
    expect(e.totalRun).toBe(1);
    expect(e.totalTout).toBe(1);
    expect(e.stats.clics).toBe(1);
  });
  it('grandissent avec les savoirs', () => {
    const e = etat({ ameliorations: ['rosee'] });
    expect(pulser(e)).toBe(5);
  });
});

describe('savoirs', () => {
  it('se révèlent selon le nombre d’exemplaires', () => {
    const e = etat({ nutriments: 1e9 });
    const a = AMELIORATION_PAR_ID.get('hyphe-1')!;
    expect(ameliorationVisible(e, a)).toBe(false);
    e.achetes[0] = 10;
    expect(ameliorationVisible(e, a)).toBe(true);
  });
  it('ne s’achètent qu’une fois', () => {
    const e = etat({ nutriments: 1e9, totalRun: 1e9 });
    expect(acheterAmelioration(e, 'pouls')).toBe(true);
    expect(acheterAmelioration(e, 'pouls')).toBe(false);
    expect(e.ameliorations.filter((x) => x === 'pouls')).toHaveLength(1);
  });
  it('« tout apprendre » respecte le budget', () => {
    const e = etat({ nutriments: 3e4, totalRun: 3e4 });
    acheterToutesAmeliorations(e);
    expect(e.nutriments).toBeGreaterThanOrEqual(0);
    expect(e.ameliorations).toContain('pouls');
    expect(e.ameliorations).toContain('humus');
  });
  it('un identifiant inconnu est refusé', () => {
    expect(acheterAmelioration(etat({ nutriments: 1e99 }), 'triche')).toBe(false);
  });
});

describe('talents', () => {
  it('exigent leurs parents', () => {
    const e = etat({ spores: 100 });
    expect(acheterTalent(e, 'filament')).toBe(false);
    expect(acheterTalent(e, 'germe')).toBe(true);
    expect(acheterTalent(e, 'filament')).toBe(true);
    expect(e.spores).toBe(97);
  });
  it('« tout éveiller » achète du moins cher au plus cher', () => {
    const e = etat({ spores: 4 });
    expect(acheterTousTalents(e)).toBe(2);
    expect(e.talents).toEqual(['germe', 'filament']);
    expect(e.spores).toBe(1);
  });
});

describe('ambre et graines', () => {
  it('les niveaux d’ambre coûtent de plus en plus et ont un maximum', () => {
    const a = AMBRE_PAR_ID.get('veille')!;
    const e = etat({ ambre: 1e9 });
    for (let i = 0; i < a.max; i++) expect(acheterAmbre(e, 'veille')).toBe(true);
    expect(acheterAmbre(e, 'veille')).toBe(false);
    expect(coutAmbre(a, 1)).toBeGreaterThan(coutAmbre(a, 0));
    expect(calculerBilan(e).horsLigneHeures).toBe(6 + 4 * a.max);
  });
  it('l’éveil exige les 8 épreuves et termine le jeu', () => {
    const e = etat({ graines: 1000 });
    expect(acheterEternel(e, 'eveil')).toBe(false);
    e.defisFinis = DEFIS.map((d) => d.id);
    expect(acheterEternel(e, 'eveil')).toBe(true);
    expect(e.fini).toBe(true);
    expect(e.stats.jalons['eveil']).toBeDefined();
  });
});

describe('lucioles', () => {
  it('apparaissent, puis disparaissent si on ne les attrape pas', () => {
    const e = etat();
    avancer(e, e.luciole.prochaine + 0.1);
    expect(e.luciole.visibleJusqua).toBeGreaterThan(e.stats.tempsJeu);
    avancer(e, 20);
    expect(e.luciole.visibleJusqua).toBe(0);
    expect(e.luciole.prochaine).toBeGreaterThan(e.stats.tempsJeu);
  });
  it('attraper une luciole donne un bonus et la fait repartir', () => {
    const e = etat();
    expect(attraperLuciole(e, 100)).toBeNull();
    avancer(e, e.luciole.prochaine + 0.1);
    const r = attraperLuciole(e, 100);
    expect(r).not.toBeNull();
    expect(e.stats.lucioles).toBe(1);
    expect(e.luciole.visibleJusqua).toBe(0);
    expect(e.luciole.bonus !== null || e.nutriments > 10).toBe(true);
  });
  it('aucune luciole en hiver', () => {
    const e = etat({ defiActif: 'hiver' });
    avancer(e, 1000);
    expect(e.luciole.visibleJusqua).toBe(0);
  });
});
