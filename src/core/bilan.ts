import { AMBRE } from './donnees/ambre';
import { AMELIORATION_PAR_ID } from './donnees/ameliorations';
import { DEFI_PAR_ID } from './donnees/defis';
import { ETERNEL_PAR_ID } from './donnees/eternels';
import { NB_TIERS } from './donnees/producteurs';
import { BONUS_SUCCES } from './donnees/succes';
import { TALENT_PAR_ID } from './donnees/talents';
import { EQ } from './equilibrage';
import type { Automate, Effet, EtatJeu } from './types';

/** Somme de tous les effets actifs : la « fiche » du réseau à un instant donné. */
export interface Bilan {
  multTier: number[];
  /** Multiplicateur appliqué une seule fois, à la sortie (nutriments). */
  multTous: number;
  palier: number;
  clicPart: number;
  clicMult: number;
  synergies: { tier: number; source: number; parUnite: number }[];
  croissance: number[];
  lucioleFreq: number;
  luciolePuiss: number;
  spores: number;
  bonusSpore: number;
  ambre: number;
  graines: number;
  horsLigneHeures: number;
  horsLigneEff: number;
  depart: number;
  autos: Set<Automate>;
  tempsMax: number;
  exposant: number;
  garderAmeliorations: boolean;
  garderTalents: boolean;
  succesMult: number;
}

export function sansAmeliorations(e: EtatJeu): boolean {
  return e.defiActif === 'racinesNues' || e.defiActif === 'grandeSecheresse';
}

/** Rassemble la liste des effets actifs, dans l’ordre des sources. */
export function effetsActifs(e: EtatJeu): Effet[] {
  const effets: Effet[] = [];
  if (!sansAmeliorations(e)) {
    for (const id of e.ameliorations) effets.push(...(AMELIORATION_PAR_ID.get(id)?.effets ?? []));
  }
  if (e.defiActif !== 'brouillard') {
    for (const id of e.talents) effets.push(...(TALENT_PAR_ID.get(id)?.effets ?? []));
  }
  for (const a of AMBRE) {
    const n = e.niveauxAmbre[a.id] ?? 0;
    for (let k = 0; k < n; k++) effets.push(...a.effetsParNiveau);
  }
  for (const id of e.eternels) effets.push(...(ETERNEL_PAR_ID.get(id)?.effets ?? []));
  for (const id of e.defisFinis) effets.push(...(DEFI_PAR_ID.get(id)?.effets ?? []));
  return effets;
}

export function calculerBilan(e: EtatJeu): Bilan {
  const b: Bilan = {
    multTier: new Array<number>(NB_TIERS).fill(1),
    multTous: 1,
    palier: EQ.palierBase,
    clicPart: 0,
    clicMult: 1,
    synergies: [],
    croissance: new Array<number>(NB_TIERS).fill(1),
    lucioleFreq: 1,
    luciolePuiss: 1,
    spores: 1,
    bonusSpore: EQ.bonusSpore,
    ambre: 1,
    graines: 1,
    horsLigneHeures: EQ.horsLigneHeures,
    horsLigneEff: EQ.horsLigneEfficacite,
    depart: 0,
    autos: new Set(),
    tempsMax: 1,
    exposant: 1,
    garderAmeliorations: false,
    garderTalents: false,
    succesMult: (1 + BONUS_SUCCES) ** e.succes.length,
  };
  for (const f of effetsActifs(e)) appliquer(b, f);
  if (e.defiActif === 'parasite') b.croissance = b.croissance.map((c) => c * 1.8);
  if (e.defiActif === 'nuit') b.exposant *= 0.8;
  b.horsLigneEff = Math.min(1, b.horsLigneEff);
  return b;
}

function appliquer(b: Bilan, f: Effet): void {
  switch (f.type) {
    case 'multTier':
      b.multTier[f.tier] = (b.multTier[f.tier] ?? 1) * f.x;
      break;
    case 'multTous':
      b.multTous *= f.x;
      break;
    case 'clic':
      b.clicPart += f.part;
      break;
    case 'clicMult':
      b.clicMult *= f.x;
      break;
    case 'palier':
      b.palier += f.plus;
      break;
    case 'synergie':
      b.synergies.push({ tier: f.tier, source: f.source, parUnite: f.parUnite });
      break;
    case 'croissance':
      b.croissance[f.tier] = (b.croissance[f.tier] ?? 1) * f.x;
      break;
    case 'luciole':
      b.lucioleFreq += f.frequence;
      b.luciolePuiss += f.puissance;
      break;
    case 'spores':
      b.spores *= f.x;
      break;
    case 'sporeBonus':
      b.bonusSpore += f.plus;
      break;
    case 'ambre':
      b.ambre *= f.x;
      break;
    case 'graines':
      b.graines *= f.x;
      break;
    case 'horsLigne':
      b.horsLigneHeures += f.heures;
      b.horsLigneEff += f.efficacite;
      break;
    case 'depart':
      b.depart = Math.max(b.depart, f.nutriments);
      break;
    case 'auto':
      b.autos.add(f.quoi);
      break;
    case 'temps':
      b.tempsMax = Math.max(b.tempsMax, f.parHeureMax);
      break;
    case 'exposant':
      b.exposant += f.plus;
      break;
    case 'garderAmeliorations':
      b.garderAmeliorations = true;
      break;
    case 'garderTalents':
      b.garderTalents = true;
      break;
    case 'eveil':
      break;
  }
}
