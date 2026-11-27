import { AMBRE_PAR_ID } from './donnees/ambre';
import { AMELIORATION_PAR_ID, AMELIORATIONS } from './donnees/ameliorations';
import { ETERNEL_PAR_ID } from './donnees/eternels';
import { TALENT_PAR_ID, TALENTS } from './donnees/talents';
import { type Bilan, calculerBilan, sansAmeliorations } from './bilan';
import { borner, devis, etageInterdit, gainClic } from './economie';
import { aleatoire } from './etat';
import type { AmeliorationAmbre, Amelioration, EtatJeu, Talent } from './types';
import { EQ } from './equilibrage';

/** Achète des exemplaires d’un étage. Renvoie le nombre acheté. */
export function acheterProducteur(e: EtatJeu, tier: number, voulu: number, b: Bilan = calculerBilan(e)): number {
  if (etageInterdit(e, tier)) return 0;
  const d = devis(e, b, tier, voulu);
  if (d.nombre === 0 || d.cout > e.nutriments) return 0;
  e.nutriments = borner(e.nutriments - d.cout);
  e.achetes[tier] = (e.achetes[tier] ?? 0) + d.nombre;
  e.quantites[tier] = (e.quantites[tier] ?? 0) + d.nombre;
  return d.nombre;
}

export function ameliorationVisible(e: EtatJeu, a: Amelioration): boolean {
  if (e.ameliorations.includes(a.id) || sansAmeliorations(e)) return false;
  if (!a.requiert) return e.totalRun >= a.cout * 0.1 || e.nutriments >= a.cout * 0.5;
  return (e.achetes[a.requiert.tier] ?? 0) >= a.requiert.nombre;
}

export function acheterAmelioration(e: EtatJeu, id: string): boolean {
  const a = AMELIORATION_PAR_ID.get(id);
  if (!a || !ameliorationVisible(e, a) || e.nutriments < a.cout) return false;
  e.nutriments -= a.cout;
  e.ameliorations.push(id);
  return true;
}

/** Achète toutes les améliorations abordables, des moins chères aux plus chères. */
export function acheterToutesAmeliorations(e: EtatJeu): number {
  let n = 0;
  for (const a of AMELIORATIONS) if (e.nutriments >= a.cout && acheterAmelioration(e, a.id)) n++;
  return n;
}

export function talentDisponible(e: EtatJeu, t: Talent): boolean {
  return !e.talents.includes(t.id) && t.parents.every((p) => e.talents.includes(p));
}

export function acheterTalent(e: EtatJeu, id: string): boolean {
  const t = TALENT_PAR_ID.get(id);
  if (!t || !talentDisponible(e, t) || e.spores < t.cout) return false;
  e.spores -= t.cout;
  e.talents.push(id);
  return true;
}

/** Achète tous les talents abordables, par ordre de coût. */
export function acheterTousTalents(e: EtatJeu): number {
  let n = 0;
  let encore = true;
  while (encore) {
    encore = false;
    const dispo = TALENTS.filter((t) => talentDisponible(e, t) && e.spores >= t.cout).sort((a, b) => a.cout - b.cout);
    const t = dispo[0];
    if (t && acheterTalent(e, t.id)) {
      n++;
      encore = true;
    }
  }
  return n;
}

export function coutAmbre(a: AmeliorationAmbre, niveau: number): number {
  return a.raison === 0 ? a.cout : Math.ceil(a.cout * a.raison ** niveau);
}

export function acheterAmbre(e: EtatJeu, id: string): boolean {
  const a = AMBRE_PAR_ID.get(id);
  if (!a) return false;
  const niveau = e.niveauxAmbre[id] ?? 0;
  const c = coutAmbre(a, niveau);
  if (niveau >= a.max || e.ambre < c) return false;
  e.ambre -= c;
  e.niveauxAmbre[id] = niveau + 1;
  return true;
}

export function acheterEternel(e: EtatJeu, id: string): boolean {
  const x = ETERNEL_PAR_ID.get(id);
  if (!x || e.eternels.includes(id) || e.graines < x.cout) return false;
  if (x.requiertDefis && e.defisFinis.length < x.requiertDefis) return false;
  e.graines -= x.cout;
  e.eternels.push(id);
  if (x.effets.some((f) => f.type === 'eveil')) {
    e.fini = true;
    e.stats.jalons['eveil'] ??= e.stats.tempsJeu;
  }
  return true;
}

/** Une pulsation sur le champignon central. */
export function pulser(e: EtatJeu, b: Bilan = calculerBilan(e)): number {
  const g = gainClic(e, b);
  if (g <= 0) return 0;
  e.stats.clics++;
  gagner(e, g);
  return g;
}

export function gagner(e: EtatJeu, n: number): void {
  e.nutriments = borner(e.nutriments + n);
  e.totalRun = borner(e.totalRun + n);
  e.totalFloraison = borner(e.totalFloraison + n);
  e.totalRenouveau = borner(e.totalRenouveau + n);
  e.totalTout = borner(e.totalTout + n);
}

export type ResultatLuciole = { type: 'production' | 'clic' | 'recolte'; valeur: number };

/** Attrape la luciole visible. */
export function attraperLuciole(e: EtatJeu, npsActuel: number, b: Bilan = calculerBilan(e)): ResultatLuciole | null {
  const l = e.luciole;
  if (l.visibleJusqua <= e.stats.tempsJeu) return null;
  l.visibleJusqua = 0;
  e.stats.lucioles++;
  const t = e.stats.tempsJeu;
  const r = aleatoire(e);
  const p = b.luciolePuiss;
  l.prochaine = t + (EQ.lucioleMin + aleatoire(e) * (EQ.lucioleMax - EQ.lucioleMin)) / b.lucioleFreq;
  if (r < 0.5) {
    l.bonus = { type: 'production', x: 7, jusqua: t + 40 * p };
    return { type: 'production', valeur: 7 };
  }
  if (r < 0.85) {
    const gain = borner(Math.min(npsActuel * 300, e.nutriments * 0.15 + npsActuel * 30) * p + 20);
    gagner(e, gain);
    return { type: 'recolte', valeur: gain };
  }
  l.bonus = { type: 'clic', x: 50, jusqua: t + 15 * p };
  return { type: 'clic', valeur: 50 };
}
