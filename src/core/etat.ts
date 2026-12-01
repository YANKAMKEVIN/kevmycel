import { NB_TIERS } from './donnees/producteurs';
import { EQ } from './equilibrage';
import type { EtatJeu } from './types';

export const VERSION_SAUVEGARDE = 2;

export function nouvelEtat(maintenant: number = Date.now(), graine: number = (maintenant % 2147483647) | 1): EtatJeu {
  return {
    version: VERSION_SAUVEGARDE,
    graine,
    nutriments: 10,
    totalRun: 0,
    totalFloraison: 0,
    totalRenouveau: 0,
    totalTout: 0,
    achetes: new Array<number>(NB_TIERS).fill(0),
    quantites: new Array<number>(NB_TIERS).fill(0),
    ameliorations: [],
    spores: 0,
    sporesRun: 0,
    sporulations: 0,
    talents: [],
    ambre: 0,
    floraisons: 0,
    niveauxAmbre: {},
    graines: 0,
    renouveaux: 0,
    eternels: [],
    defiActif: null,
    defisFinis: [],
    succes: [],
    luciole: { prochaine: EQ.lucioleMin, visibleJusqua: 0, bonus: null },
    stats: { tempsJeu: 0, tempsRun: 0, tempsFloraison: 0, tempsRenouveau: 0, clics: 0, lucioles: 0, meilleurNps: 0, jalons: {} },
    options: {
      notation: 'suffixes',
      son: true,
      effets: true,
      achatMode: 1,
      autos: { producteurs: true, ameliorations: true, sporulation: false, talents: true, floraison: false },
      seuilSporulation: 2,
    },
    horodatage: maintenant,
    fini: false,
    guideFait: false,
  };
}

/** Générateur pseudo-aléatoire déterministe (mulberry32) : renvoie [0, 1) et fait avancer la graine. */
export function aleatoire(e: EtatJeu): number {
  let t = (e.graine = (e.graine + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
