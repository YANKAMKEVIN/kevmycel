import { describe, expect, it } from 'vitest';
import { AMBRE } from '../src/core/donnees/ambre';
import { DEFIS } from '../src/core/donnees/defis';
import { ETERNELS } from '../src/core/donnees/eternels';
import { TALENTS } from '../src/core/donnees/talents';
import { composerEloge, performance, prochaineRecompense, rangEloge, type Reussite, titreEloge, TITRES } from '../src/core/eloge';
import { formater } from '../src/core/nombres';
import { etat } from './aides';

const f = (n: number) => formater(n);
const reussite = (r: Partial<Reussite> = {}): Reussite => ({ genre: 'sporulation', gain: 3, duree: 754, reserve: 0, ...r });

describe('titres de réussite', () => {
  it('entre 6 et 8 titres, tous différents', () => {
    expect(TITRES.length).toBeGreaterThanOrEqual(6);
    expect(TITRES.length).toBeLessThanOrEqual(8);
    expect(new Set(TITRES).size).toBe(TITRES.length);
  });
  it('ils tournent : jamais deux fois le même d’affilée, et le rang suit les réussites', () => {
    for (let i = 0; i < 40; i++) expect(titreEloge(i)).not.toBe(titreEloge(i + 1));
    expect(new Set(Array.from({ length: TITRES.length }, (_, i) => titreEloge(i))).size).toBe(TITRES.length);
    expect(titreEloge(-1)).toBe(TITRES[TITRES.length - 1]);
    const e = etat({ sporulations: 4, floraisons: 2, renouveaux: 1, defisFinis: ['secheresse'] });
    expect(rangEloge(e)).toBe(8);
    expect(composerEloge(reussite(), etat({ sporulations: 1 }), f).titre).toBe(TITRES[0]);
    expect(composerEloge(reussite(), etat({ sporulations: 2 }), f).titre).toBe(TITRES[1]);
  });
});

describe('phrase de performance', () => {
  it('nomme la première sporulation et sa durée', () => {
    expect(performance(reussite(), etat({ sporulations: 1 }))).toBe('Ta toute première sporulation en 12 min 34 s.');
  });
  it('remarque une réserve plus que doublée', () => {
    expect(performance(reussite({ gain: 12, reserve: 10, duree: 200 }), etat({ sporulations: 5 }))).toBe('Réserve de spores plus que doublée en 3 min 20 s.');
  });
  it('sinon compte les sporulations, floraisons et renouveaux', () => {
    expect(performance(reussite({ gain: 2, reserve: 10, duree: 59 }), etat({ sporulations: 5 }))).toBe('5e sporulation, bouclée en 59 s.');
    expect(performance(reussite({ genre: 'floraison', duree: 3 * 3600 + 120 }), etat({ floraisons: 1 }))).toBe('Ta toute première Floraison, après 3 h 2 min de pousse.');
    expect(performance(reussite({ genre: 'floraison', duree: 600 }), etat({ floraisons: 3 }))).toBe('3e Floraison, menée en 10 min 0 s.');
    expect(performance(reussite({ genre: 'renouveau', duree: 36000 }), etat({ renouveaux: 1 }))).toBe('La forêt renaît pour la première fois, après 10 h 0 min.');
    expect(performance(reussite({ genre: 'renouveau', duree: 0 }), etat({ renouveaux: 2 }))).toBe('2e Renouveau, accompli sans faiblir.');
  });
  it('épreuve : son nom et le compte des épreuves surmontées', () => {
    expect(performance(reussite({ genre: 'epreuve', defi: 'hiver', gain: 0, duree: 0 }), etat({ defisFinis: ['secheresse', 'hiver'] }))).toBe('Hiver long surmontée : 2 épreuves sur 8.');
  });
});

describe('gain et prochaine récompense', () => {
  it('le gain s’accorde au singulier et au pluriel', () => {
    expect(composerEloge(reussite({ gain: 1 }), etat({ sporulations: 1 }), f).gain).toBe('+1 spore');
    expect(composerEloge(reussite({ gain: 1500 }), etat({ sporulations: 2 }), f).gain).toBe('+1,50 k spores');
    expect(composerEloge(reussite({ genre: 'floraison', gain: 4 }), etat({ floraisons: 1 }), f).gain).toBe('+4 ambre');
    expect(composerEloge(reussite({ genre: 'renouveau', gain: 1 }), etat({ renouveaux: 1 }), f).gain).toBe('+1 graine d’éternité');
    expect(composerEloge(reussite({ genre: 'epreuve', defi: 'secheresse' }), etat({ defisFinis: ['secheresse'] }), f).gain).toBe('Récompense acquise : Hyphes et Rhizomorphes ×50.');
  });
  it('sporulation : le talent le moins cher, à éveiller ou encore à atteindre', () => {
    const premier = [...TALENTS].filter((t) => t.parents.length === 0).sort((a, b) => a.cout - b.cout)[0];
    expect(premier).toBeDefined();
    if (!premier) return;
    expect(prochaineRecompense(reussite(), etat({ sporulations: 1, spores: premier.cout }), f)).toBe(`À éveiller tout de suite dans l’arbre des spores : ${premier.nom}.`);
    const tous = etat({ sporulations: 9, talents: TALENTS.map((t) => t.id) });
    expect(prochaineRecompense(reussite(), tous, f)).toMatch(/Tout l’arbre des spores est éveillé/);
    const cher = etat({ sporulations: 3, spores: 0, talents: [premier.id] });
    expect(prochaineRecompense(reussite(), cher, f)).toMatch(/^Encore \d+ spores? pour éveiller .+\.$/);
  });
  it('floraison : l’épreuve qui se dévoile, puis le bienfait le moins cher', () => {
    expect(prochaineRecompense(reussite({ genre: 'floraison' }), etat({ floraisons: 1 }), f)).toBe(`Une nouvelle épreuve se dévoile : ${DEFIS[0]?.nom}.`);
    expect(prochaineRecompense(reussite({ genre: 'floraison' }), etat({ floraisons: 20, ambre: 0 }), f)).toMatch(/^Encore 1 ambre pour /);
    expect(prochaineRecompense(reussite({ genre: 'floraison' }), etat({ floraisons: 20, ambre: 50 }), f)).toMatch(/^Bienfait à ta portée : /);
    const plein = etat({ floraisons: 20, niveauxAmbre: Object.fromEntries(AMBRE.map((a) => [a.id, a.max])) });
    expect(prochaineRecompense(reussite({ genre: 'floraison' }), plein, f)).toMatch(/cap sur le Renouveau/);
  });
  it('renouveau et épreuve : ce qui reste avant l’éveil', () => {
    expect(prochaineRecompense(reussite({ genre: 'renouveau' }), etat({ renouveaux: 1, graines: 1 }), f)).toBe(`À planter tout de suite : ${ETERNELS[0]?.nom}.`);
    expect(prochaineRecompense(reussite({ genre: 'renouveau' }), etat({ renouveaux: 1, graines: 1, eternels: ['racines'] }), f)).toBe('Encore 1 graine pour Saisons qui tournent.');
    expect(prochaineRecompense(reussite({ genre: 'renouveau' }), etat({ renouveaux: 9, eternels: ETERNELS.map((x) => x.id) }), f)).toMatch(/forêt est éternelle/);
    expect(prochaineRecompense(reussite({ genre: 'epreuve', defi: 'secheresse' }), etat({ defisFinis: ['secheresse'] }), f)).toBe('Encore 7 épreuves avant de pouvoir éveiller l’Arbre-Monde.');
    expect(prochaineRecompense(reussite({ genre: 'epreuve', defi: 'nuit' }), etat({ defisFinis: DEFIS.map((d) => d.id) }), f)).toMatch(/Toutes les épreuves sont surmontées/);
  });
  it('la carte a quatre lignes non vides, la prochaine récompense en dernier', () => {
    const x = composerEloge(reussite(), etat({ sporulations: 1, spores: 3 }), f);
    expect(Object.keys(x)).toEqual(['titre', 'performance', 'gain', 'suite']);
    for (const ligne of Object.values(x)) expect(ligne.length).toBeGreaterThan(3);
  });
});
