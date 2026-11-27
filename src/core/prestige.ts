import { type Bilan, calculerBilan } from './bilan';
import { DEFI_PAR_ID, DEFIS } from './donnees/defis';
import { NB_TIERS } from './donnees/producteurs';
import { EQ } from './equilibrage';
import type { Contrainte, EtatJeu } from './types';

function gainRacine(total: number, seuil: number, racine: number, mult: number): number {
  if (total < seuil) return 0;
  return Math.floor((total / seuil) ** (1 / racine) * mult);
}

export function gainSpores(e: EtatJeu, b: Bilan = calculerBilan(e)): number {
  return gainRacine(e.totalRun, EQ.seuilSpore, EQ.racineSpore, b.spores);
}

export function gainAmbre(e: EtatJeu, b: Bilan = calculerBilan(e)): number {
  return gainRacine(e.totalFloraison, EQ.seuilAmbre, EQ.racineAmbre, b.ambre);
}

export function gainGraines(e: EtatJeu, b: Bilan = calculerBilan(e)): number {
  return gainRacine(e.totalRenouveau, EQ.seuilGraine, EQ.racineGraine, b.graines);
}

/** Remet le cycle à zéro (étages, nutriments, améliorations selon les acquis). */
function resetCycle(e: EtatJeu, b: Bilan): void {
  e.nutriments = 10 + b.depart;
  e.totalRun = 0;
  e.achetes = new Array<number>(NB_TIERS).fill(0);
  e.quantites = new Array<number>(NB_TIERS).fill(0);
  if (!b.garderAmeliorations) e.ameliorations = [];
  e.stats.tempsRun = 0;
  e.luciole.bonus = null;
}

function jalon(e: EtatJeu, nom: string): void {
  e.stats.jalons[nom] ??= e.stats.tempsJeu;
}

export function defiReussi(e: EtatJeu): boolean {
  const d = e.defiActif ? DEFI_PAR_ID.get(e.defiActif) : undefined;
  return !!d && e.totalRun >= d.objectif;
}

/** Sporulation : échange le cycle contre des spores. */
export function sporuler(e: EtatJeu): number {
  const b = calculerBilan(e);
  const gain = gainSpores(e, b);
  if (gain < 1 && !defiReussi(e)) return 0;
  if (defiReussi(e) && e.defiActif) {
    e.defisFinis.push(e.defiActif);
    jalon(e, `defi:${e.defiActif}`);
    e.defiActif = null;
  }
  e.spores += gain;
  e.sporesRun += gain;
  e.sporulations++;
  jalon(e, 'sporulation');
  resetCycle(e, calculerBilan(e));
  return gain;
}

/** Floraison : échange les spores contre de l’ambre. */
export function fleurir(e: EtatJeu): number {
  const b = calculerBilan(e);
  const gain = gainAmbre(e, b);
  if (gain < 1) return 0;
  e.ambre += gain;
  e.floraisons++;
  jalon(e, 'floraison');
  e.defiActif = null;
  e.spores = 0;
  e.sporesRun = 0;
  if (!b.garderTalents) e.talents = [];
  e.totalFloraison = 0;
  e.stats.tempsFloraison = 0;
  const apres = calculerBilan(e);
  resetCycle(e, apres);
  if (!apres.garderAmeliorations) e.ameliorations = [];
  return gain;
}

/** Renouveau : la forêt meurt et renaît ; l’ambre devient graines d’éternité. */
export function renaitre(e: EtatJeu): number {
  const b = calculerBilan(e);
  const gain = gainGraines(e, b);
  if (gain < 1) return 0;
  e.graines += gain;
  e.renouveaux++;
  jalon(e, 'renouveau');
  e.defiActif = null;
  e.ambre = 0;
  e.niveauxAmbre = {};
  e.spores = 0;
  e.sporesRun = 0;
  e.totalFloraison = 0;
  e.totalRenouveau = 0;
  e.stats.tempsFloraison = 0;
  e.stats.tempsRenouveau = 0;
  const apres = calculerBilan(e);
  if (!apres.garderTalents) e.talents = [];
  resetCycle(e, apres);
  e.ameliorations = [];
  return gain;
}

export function epreuvesDebloquees(e: EtatJeu): boolean {
  return nbEpreuvesVisibles(e) > 0;
}

/** Une épreuve de plus se dévoile à chaque Floraison (et toutes restent ouvertes après un Renouveau). */
export function nbEpreuvesVisibles(e: EtatJeu): number {
  if (e.renouveaux > 0) return DEFIS.length;
  return Math.min(DEFIS.length, e.floraisons);
}

export function epreuveVisible(e: EtatJeu, id: Contrainte): boolean {
  return DEFIS.findIndex((d) => d.id === id) < nbEpreuvesVisibles(e);
}

/** Entre dans une épreuve : le cycle en cours est perdu. */
export function entrerDefi(e: EtatJeu, id: Contrainte): boolean {
  if (!epreuveVisible(e, id) || e.defisFinis.includes(id) || e.defiActif) return false;
  e.defiActif = id;
  resetCycle(e, calculerBilan(e));
  return true;
}

/** Abandonne l’épreuve en cours, sans récompense. */
export function quitterDefi(e: EtatJeu): void {
  if (!e.defiActif) return;
  e.defiActif = null;
  resetCycle(e, calculerBilan(e));
}
