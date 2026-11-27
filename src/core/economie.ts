import type { Bilan } from './bilan';
import { NB_TIERS, PRODUCTEURS, SEUIL_EPUISEMENT } from './donnees/producteurs';
import { EQ } from './equilibrage';
import { maxAbordable, sommeGeo } from './nombres';
import type { EtatJeu } from './types';

/** Plus grand nombre manipulé : on reste loin de l’infini des flottants. */
export const PLAFOND = 1e300;

export function borner(n: number): number {
  if (!Number.isFinite(n) || Number.isNaN(n)) return n > 0 ? PLAFOND : 0;
  return Math.min(PLAFOND, Math.max(0, n));
}

export function raison(b: Bilan, tier: number): number {
  const p = PRODUCTEURS[tier];
  if (!p) return Infinity;
  return 1 + (p.croissance - 1) * (b.croissance[tier] ?? 1);
}

/** Prix du (n+1)-ième exemplaire d’un étage. */
export function prix(b: Bilan, tier: number, n: number): number {
  const p = PRODUCTEURS[tier];
  if (!p) return Infinity;
  const brut = p.cout * raison(b, tier) ** n;
  if (brut <= SEUIL_EPUISEMENT) return brut;
  return brut * (brut / SEUIL_EPUISEMENT) ** EQ.epuisement;
}

/** Coût et nombre réel pour acheter jusqu’à `voulu` exemplaires (Infinity = maximum abordable). */
export function devis(e: EtatJeu, b: Bilan, tier: number, voulu: number): { nombre: number; cout: number } {
  const p = PRODUCTEURS[tier];
  if (!p) return { nombre: 0, cout: 0 };
  const r = raison(b, tier);
  let n = e.achetes[tier] ?? 0;
  let cout = 0;
  let nombre = 0;
  if (voulu === Infinity) {
    // Voie rapide : suite géométrique tant que le sol n’est pas épuisé.
    const nSeuil = Math.floor(Math.log(SEUIL_EPUISEMENT / p.cout) / Math.log(r));
    if (n < nSeuil) {
      const k = Math.min(maxAbordable(e.nutriments, prix(b, tier, n), r), nSeuil - n);
      cout = sommeGeo(prix(b, tier, n), r, k);
      nombre = k;
      n += k;
    }
  }
  const limite = Math.min(voulu, 2000);
  while (nombre < limite) {
    const pr = prix(b, tier, n);
    if (voulu === Infinity && cout + pr > e.nutriments) break;
    cout += pr;
    nombre++;
    n++;
  }
  return { nombre, cout };
}

export function etageInterdit(e: EtatJeu, tier: number): boolean {
  return e.defiActif === 'monoculture' && tier >= 4;
}

/** Multiplicateur propre à un étage (hors bonus globaux). */
export function multEtage(e: EtatJeu, b: Bilan, tier: number): number {
  let m = (b.multTier[tier] ?? 1) * b.palier ** Math.floor((e.achetes[tier] ?? 0) / 10);
  for (const s of b.synergies) if (s.tier === tier) m *= 1 + s.parUnite * (e.achetes[s.source] ?? 0);
  return m;
}

/** Multiplicateur commun à toute la cascade. */
export function multGlobal(e: EtatJeu, b: Bilan): number {
  let m = b.succesMult * b.multTous;
  if (e.defiActif !== 'brouillard') m *= 1 + e.spores * b.bonusSpore;
  if (b.tempsMax > 1) m *= Math.min(b.tempsMax, 1 + e.stats.tempsRun / 3600);
  const bonus = e.luciole.bonus;
  if (bonus && bonus.type === 'production' && bonus.jusqua > e.stats.tempsJeu) m *= bonus.x;
  return m;
}

/** Production par seconde de chaque étage (unités de l’étage du dessous, ou nutriments pour l’étage 0). */
export function productions(e: EtatJeu, b: Bilan): number[] {
  const out = new Array<number>(NB_TIERS).fill(0);
  for (let t = 0; t < NB_TIERS; t++) {
    const p = PRODUCTEURS[t];
    if (!p || etageInterdit(e, t)) continue;
    out[t] = (e.quantites[t] ?? 0) * p.taux * multEtage(e, b, t);
  }
  return out;
}

/** Nutriments par seconde, après exposant et malus d’épreuve. */
export function nps(e: EtatJeu, b: Bilan, prods: number[] = productions(e, b)): number {
  let n = (prods[0] ?? 0) * multGlobal(e, b);
  if (n <= 0) return 0;
  if (e.defiActif === 'secheresse' || e.defiActif === 'grandeSecheresse') n /= 1e3;
  if (e.defiActif === 'hiver') n *= 0.5;
  if (b.exposant !== 1 && n > 1) n = n ** b.exposant;
  return borner(n);
}

export function gainClic(e: EtatJeu, b: Bilan, n: number = nps(e, b)): number {
  if (e.defiActif === 'hiver') return 0;
  let g = (1 + b.clicPart * n) * b.clicMult;
  const bonus = e.luciole.bonus;
  if (bonus && bonus.type === 'clic' && bonus.jusqua > e.stats.tempsJeu) g *= bonus.x;
  return borner(g);
}
