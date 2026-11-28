import type { Bilan } from './bilan';
import { NB_TIERS, PRODUCTEURS } from './donnees/producteurs';
import { borner, etageInterdit, multEtage, nps } from './economie';
import type { EtatJeu } from './types';

/**
 * Avance d’un palier en résolvant la cascade exactement.
 *
 * Entre deux achats, chaque étage t produit l’étage du dessous au taux constant r_t :
 * q_{t-1}' = r_t · q_t. Ce système est triangulaire et nilpotent, sa solution est un
 * polynôme exact (série de Taylor finie) :
 *   q_k(τ) = Σ_{j ≥ k} q_j(0) · (r_{k+1} · … · r_j) · τ^{j-k} / (j-k)!
 * Les nutriments (intégrale de nps, qui peut passer par un exposant) sont intégrés par
 * Gauss-Legendre à 5 points, exact pour un polynôme de degré ≤ 9 quand l’exposant vaut 1.
 *
 * Contrairement à un pas d’Euler, la longueur du palier ne change pas le résultat tant que
 * les multiplicateurs ne bougent pas : seuls les achats (automates) restent discrets.
 * Renvoie les nutriments gagnés. Ne touche ni aux compteurs de temps ni aux lucioles.
 */
const GL_X = [-0.906179845938664, -0.5384693101056831, 0, 0.5384693101056831, 0.906179845938664];
const GL_W = [0.2369268850561891, 0.4786286704993665, 0.5688888888888889, 0.4786286704993665, 0.2369268850561891];

// Tampons réutilisés : le rattrapage enchaîne jusqu’à des milliers de paliers.
const taux = new Array<number>(NB_TIERS).fill(0);
const depart = new Array<number>(NB_TIERS).fill(0);
const prods = new Array<number>(NB_TIERS).fill(0);

/** Quantité de l’étage k après τ secondes, à partir de `depart` et `taux`. */
function quantite(k: number, tau: number): number {
  let somme = 0;
  let coef = 1; // r_{k+1} · … · r_j · τ^{j-k} / (j-k)!
  for (let j = k; j < NB_TIERS; j++) {
    if (j > k) {
      coef *= ((taux[j] ?? 0) * tau) / (j - k);
      if (coef === 0) break;
    }
    const q = depart[j] ?? 0;
    if (q > 0) somme += q * coef;
  }
  return borner(somme);
}

export function avancerPalier(e: EtatJeu, dt: number, b: Bilan): number {
  if (!(dt > 0)) return 0;
  for (let t = 0; t < NB_TIERS; t++) {
    const p = PRODUCTEURS[t];
    taux[t] = !p || etageInterdit(e, t) ? 0 : p.taux * multEtage(e, b, t);
    depart[t] = e.quantites[t] ?? 0;
  }
  // Nutriments : quadrature sur le palier, avec le temps de cycle au point évalué
  // (le bonus de temps de certaines récompenses en dépend).
  const tempsRun = e.stats.tempsRun;
  let gain = 0;
  let meilleur = 0;
  for (let i = 0; i < GL_X.length; i++) {
    const tau = ((GL_X[i] ?? 0) + 1) * 0.5 * dt;
    prods.fill(0);
    prods[0] = quantite(0, tau) * (taux[0] ?? 0);
    e.stats.tempsRun = tempsRun + tau;
    const n = nps(e, b, prods);
    gain += (GL_W[i] ?? 0) * n;
    if (n > meilleur) meilleur = n;
  }
  e.stats.tempsRun = tempsRun;
  gain = borner(gain * 0.5 * dt);
  for (let k = 0; k < NB_TIERS - 1; k++) e.quantites[k] = quantite(k, dt);
  if (meilleur > e.stats.meilleurNps) e.stats.meilleurNps = meilleur;
  return gain;
}
