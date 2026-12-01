import { AMBRE_PAR_ID } from './donnees/ambre';
import { AMELIORATION_PAR_ID } from './donnees/ameliorations';
import { DEFI_PAR_ID } from './donnees/defis';
import { ETERNEL_PAR_ID } from './donnees/eternels';
import { NB_TIERS } from './donnees/producteurs';
import { SUCCES_PAR_ID } from './donnees/succes';
import { TALENT_PAR_ID } from './donnees/talents';
import { borner } from './economie';
import { nouvelEtat, VERSION_SAUVEGARDE } from './etat';
import type { Contrainte, EtatJeu } from './types';

export const CLE = 'kevmycel.sauvegarde';
export const CLE_SECOURS = 'kevmycel.secours';

export interface Stockage {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

interface Enveloppe {
  v: number;
  t: number;
  somme: string;
  donnees: unknown;
}

/** Empreinte FNV-1a 32 bits : détecte une sauvegarde tronquée ou modifiée. */
export function empreinte(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/** Migrations successives : MIGRATIONS[n] transforme la version n en n+1. */
export const MIGRATIONS: Record<number, (d: Record<string, unknown>) => Record<string, unknown>> = {
  0: (d) => ({ ...d, version: 1 }),
  // Version 2 : drapeau du premier geste guidé. Une partie déjà commencée n’a plus besoin de la main fantôme.
  1: (d) => ({ ...d, version: 2, guideFait: dejaJoue(d) }),
};

/** Vrai si la partie (d’un format antérieur au guide) a déjà vu un geste du joueur ou la moindre récolte. */
function dejaJoue(d: Record<string, unknown>): boolean {
  const stats = (d['stats'] ?? {}) as Record<string, unknown>;
  const positif = (v: unknown): boolean => typeof v === 'number' && v > 0;
  return positif(stats['clics']) || positif(d['totalTout']) || (Array.isArray(d['achetes']) && d['achetes'].some(positif));
}

export function migrer(d: Record<string, unknown>): Record<string, unknown> {
  let v = typeof d['version'] === 'number' ? (d['version'] as number) : 0;
  let x = d;
  while (v < VERSION_SAUVEGARDE) {
    const m = MIGRATIONS[v];
    if (!m) throw new Error(`Migration manquante depuis la version ${v}`);
    x = m(x);
    v++;
  }
  return x;
}

const nombre = (v: unknown, defaut = 0): number => (typeof v === 'number' && Number.isFinite(v) ? borner(v) : defaut);
const entier = (v: unknown): number => Math.floor(nombre(v));
const listeIds = (v: unknown, connus: ReadonlyMap<string, unknown>): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && connus.has(x)))] : [];
const tableau = (v: unknown, f: (x: unknown) => number): number[] =>
  Array.from({ length: NB_TIERS }, (_, i) => (Array.isArray(v) ? f(v[i]) : 0));

/** Reconstruit un état sûr à partir de données quelconques : tout champ invalide reprend sa valeur par défaut. */
export function assainir(brut: unknown, maintenant = Date.now()): EtatJeu {
  const d = migrer(typeof brut === 'object' && brut !== null ? (brut as Record<string, unknown>) : {});
  const e = nouvelEtat(maintenant);
  e.graine = entier(d['graine']) | 1;
  for (const k of ['nutriments', 'totalRun', 'totalFloraison', 'totalRenouveau', 'totalTout', 'spores', 'sporesRun', 'ambre', 'graines'] as const) {
    e[k] = nombre(d[k], e[k]);
  }
  for (const k of ['sporulations', 'floraisons', 'renouveaux'] as const) e[k] = entier(d[k]);
  e.achetes = tableau(d['achetes'], entier);
  e.quantites = tableau(d['quantites'], (x) => nombre(x));
  e.ameliorations = listeIds(d['ameliorations'], AMELIORATION_PAR_ID);
  e.talents = listeIds(d['talents'], TALENT_PAR_ID);
  e.eternels = listeIds(d['eternels'], ETERNEL_PAR_ID);
  e.succes = listeIds(d['succes'], SUCCES_PAR_ID);
  e.defisFinis = listeIds(d['defisFinis'], DEFI_PAR_ID) as Contrainte[];
  e.defiActif = typeof d['defiActif'] === 'string' && DEFI_PAR_ID.has(d['defiActif']) ? (d['defiActif'] as Contrainte) : null;
  const na = d['niveauxAmbre'];
  if (na && typeof na === 'object') {
    for (const [id, n] of Object.entries(na)) {
      const a = AMBRE_PAR_ID.get(id);
      if (a) e.niveauxAmbre[id] = Math.min(a.max, entier(n));
    }
  }
  const s = (d['stats'] ?? {}) as Record<string, unknown>;
  for (const k of ['tempsJeu', 'tempsRun', 'tempsFloraison', 'tempsRenouveau', 'clics', 'lucioles', 'meilleurNps'] as const) e.stats[k] = nombre(s[k]);
  if (s['jalons'] && typeof s['jalons'] === 'object') {
    for (const [k, v] of Object.entries(s['jalons'] as Record<string, unknown>)) if (typeof v === 'number') e.stats.jalons[k] = v;
  }
  const l = (d['luciole'] ?? {}) as Record<string, unknown>;
  e.luciole.prochaine = nombre(l['prochaine'], e.stats.tempsJeu + 60);
  const o = (d['options'] ?? {}) as Record<string, unknown>;
  if (o['notation'] === 'scientifique') e.options.notation = 'scientifique';
  if (typeof o['son'] === 'boolean') e.options.son = o['son'];
  if (typeof o['effets'] === 'boolean') e.options.effets = o['effets'];
  if (o['achatMode'] === 10 || o['achatMode'] === 'max') e.options.achatMode = o['achatMode'];
  e.options.seuilSporulation = Math.min(1000, Math.max(0, nombre(o['seuilSporulation'], 2)));
  const autos = (o['autos'] ?? {}) as Record<string, unknown>;
  for (const k of Object.keys(e.options.autos) as (keyof typeof e.options.autos)[]) {
    if (typeof autos[k] === 'boolean') e.options.autos[k] = autos[k] as boolean;
  }
  e.horodatage = nombre(d['horodatage'], maintenant);
  e.fini = d['fini'] === true;
  e.guideFait = d['guideFait'] === true;
  return e;
}

export function serialiser(e: EtatJeu, maintenant = Date.now()): string {
  const donnees = { ...e, horodatage: maintenant };
  const json = JSON.stringify(donnees);
  const env: Enveloppe = { v: VERSION_SAUVEGARDE, t: maintenant, somme: empreinte(json), donnees };
  return JSON.stringify(env);
}

/** Lit une enveloppe ; renvoie null si elle est corrompue. */
export function deserialiser(texte: string | null, maintenant = Date.now()): EtatJeu | null {
  if (!texte) return null;
  try {
    const env = JSON.parse(texte) as Partial<Enveloppe>;
    if (!env || typeof env !== 'object' || !('donnees' in env)) return null;
    if (env.somme !== empreinte(JSON.stringify(env.donnees))) return null;
    return assainir(env.donnees, maintenant);
  } catch {
    return null;
  }
}

/**
 * Écrit la sauvegarde ; l’ancienne version valide devient la sauvegarde de secours.
 * Si le stockage est plein, la copie de secours est sacrifiée pour garder la partie à jour.
 */
export function sauvegarder(st: Stockage, e: EtatJeu, maintenant = Date.now()): boolean {
  let texte: string;
  try {
    texte = serialiser(e, maintenant);
  } catch {
    return false;
  }
  try {
    const precedente = st.getItem(CLE);
    if (precedente && deserialiser(precedente)) st.setItem(CLE_SECOURS, precedente);
  } catch {
    /* secours impossible (stockage plein ou refusé) : la principale passe d’abord */
  }
  try {
    st.setItem(CLE, texte);
    return true;
  } catch {
    /* plein : on retente sans la copie de secours */
  }
  try {
    st.removeItem(CLE_SECOURS);
    st.setItem(CLE, texte);
    return true;
  } catch {
    return false;
  }
}

/**
 * Version de la sauvegarde principale stockée (0 si absente ou illisible). Une version plus
 * grande que VERSION_SAUVEGARDE vient d’un jeu plus récent (vieille page encore en cache) :
 * on ne doit jamais l’écraser.
 */
export function versionStockee(st: Stockage): number {
  try {
    const env = JSON.parse(st.getItem(CLE) ?? 'null') as Partial<Enveloppe> | null;
    return env && typeof env === 'object' && typeof env.v === 'number' && Number.isFinite(env.v) ? env.v : 0;
  } catch {
    return 0;
  }
}

/** Charge la sauvegarde principale, sinon le secours, sinon null. */
export function charger(st: Stockage, maintenant = Date.now()): { etat: EtatJeu; source: 'principale' | 'secours' } | null {
  try {
    const p = deserialiser(st.getItem(CLE), maintenant);
    if (p) return { etat: p, source: 'principale' };
    const s = deserialiser(st.getItem(CLE_SECOURS), maintenant);
    if (s) return { etat: s, source: 'secours' };
  } catch {
    /* stockage inaccessible : on repart de zéro */
  }
  return null;
}

/** Code d’export à copier-coller (base64 de l’enveloppe). */
export function exporter(e: EtatJeu, maintenant = Date.now()): string {
  const bytes = new TextEncoder().encode(serialiser(e, maintenant));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return 'KM1:' + btoa(bin);
}

export function importer(code: string, maintenant = Date.now()): EtatJeu | null {
  try {
    const brut = code.trim().replace(/^KM1:/, '');
    const bin = atob(brut);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return deserialiser(new TextDecoder().decode(bytes), maintenant);
  } catch {
    return null;
  }
}
