import { acheterProducteur, acheterTousTalents, acheterToutesAmeliorations, gagner } from './actions';
import { type Bilan, calculerBilan } from './bilan';
import { NB_TIERS } from './donnees/producteurs';
import { SUCCES } from './donnees/succes';
import { borner, nps, productions } from './economie';
import { aleatoire } from './etat';
import { EQ } from './equilibrage';
import { defiReussi, fleurir, gainAmbre, gainSpores, sporuler } from './prestige';
import type { EtatJeu } from './types';

export type Evenement =
  | { type: 'succes'; id: string }
  | { type: 'defi'; id: string }
  | { type: 'luciole' }
  | { type: 'sporulation'; gain: number }
  | { type: 'floraison'; gain: number };

/** Fait avancer la simulation de `dt` secondes. Renvoie les événements notables. */
export function avancer(e: EtatJeu, dt: number, b: Bilan = calculerBilan(e)): Evenement[] {
  const ev: Evenement[] = [];
  if (dt <= 0) return ev;
  const prods = productions(e, b);
  const n = nps(e, b, prods);
  for (let t = 1; t < NB_TIERS; t++) {
    const p = prods[t] ?? 0;
    if (p > 0) e.quantites[t - 1] = borner((e.quantites[t - 1] ?? 0) + p * dt);
  }
  if (n > 0) gagner(e, n * dt);
  if (n > e.stats.meilleurNps) e.stats.meilleurNps = n;
  compterTemps(e, dt, b, ev);
  return ev;
}

/** Fait passer `dt` secondes sur les compteurs de temps et le cycle des lucioles. */
export function compterTemps(e: EtatJeu, dt: number, b: Bilan, ev: Evenement[]): void {
  const s = e.stats;
  s.tempsJeu += dt;
  s.tempsRun += dt;
  s.tempsFloraison += dt;
  s.tempsRenouveau += dt;
  majLucioles(e, b, ev);
}

function majLucioles(e: EtatJeu, b: Bilan, ev: Evenement[]): void {
  const l = e.luciole;
  const t = e.stats.tempsJeu;
  if (l.bonus && l.bonus.jusqua <= t) l.bonus = null;
  if (l.visibleJusqua > 0 && l.visibleJusqua <= t) {
    l.visibleJusqua = 0;
    l.prochaine = t + (EQ.lucioleMin + aleatoire(e) * (EQ.lucioleMax - EQ.lucioleMin)) / b.lucioleFreq;
  }
  if (l.visibleJusqua === 0 && t >= l.prochaine && e.defiActif !== 'hiver') {
    l.visibleJusqua = t + EQ.lucioleVisible;
    ev.push({ type: 'luciole' });
  }
}

/** Vérifie les succès et l’épreuve en cours. À appeler environ une fois par seconde. */
export function verifier(e: EtatJeu): Evenement[] {
  const ev: Evenement[] = [];
  for (const s of SUCCES) {
    if (!e.succes.includes(s.id) && s.test(e)) {
      e.succes.push(s.id);
      ev.push({ type: 'succes', id: s.id });
    }
  }
  if (e.defiActif && defiReussi(e)) {
    const id = e.defiActif;
    sporuler(e);
    ev.push({ type: 'defi', id });
  }
  return ev;
}

/** Les automates débloqués, s’ils sont activés dans les options. */
export function automatiser(e: EtatJeu, b: Bilan = calculerBilan(e)): Evenement[] {
  const ev: Evenement[] = [];
  const o = e.options.autos;
  if (b.autos.has('ameliorations') && o.ameliorations) acheterToutesAmeliorations(e);
  if (b.autos.has('producteurs') && o.producteurs) {
    const bb = calculerBilan(e);
    for (let t = NB_TIERS - 1; t >= 0; t--) acheterProducteur(e, t, Infinity, bb);
  }
  if (b.autos.has('talents') && o.talents) acheterTousTalents(e);
  if (b.autos.has('floraison') && o.floraison && !e.defiActif) {
    const g = gainAmbre(e, b);
    if (g >= Math.max(1, e.ambre)) ev.push({ type: 'floraison', gain: fleurir(e) });
  }
  if (b.autos.has('sporulation') && o.sporulation && !e.defiActif) {
    const g = gainSpores(e, b);
    if (g >= Math.max(1, e.spores * e.options.seuilSporulation)) ev.push({ type: 'sporulation', gain: sporuler(e) });
  }
  return ev;
}

/** Pas complet d’une seconde de jeu (ou moins) : production, automates, vérifications. */
export function pas(e: EtatJeu, dt: number): Evenement[] {
  const b = calculerBilan(e);
  const ev = avancer(e, dt, b);
  ev.push(...automatiser(e, b), ...verifier(e));
  return ev;
}
