/** Formatage des grands nombres, à la française. */

const SUFFIXES = ['', 'k', 'M', 'Md', 'Bn', 'Bd', 'Tn', 'Td', 'Qn', 'Qd', 'Sx', 'Sd', 'Sp', 'Sg', 'On', 'Od', 'Nn', 'Nd', 'Dc'];

export type Notation = 'suffixes' | 'scientifique';

function arrondi(v: number, chiffres: number): string {
  return v.toLocaleString('fr-FR', { minimumFractionDigits: chiffres, maximumFractionDigits: chiffres }).replace(/[\u202f\u00a0]/g, ' ');
}

/** Formate un nombre de ressource : 1 234 ; 12,3 M ; 4,56e78. */
export function formater(n: number, notation: Notation = 'suffixes'): string {
  if (Number.isNaN(n)) return '0';
  if (!Number.isFinite(n)) return n > 0 ? '∞' : '-∞';
  if (n < 0) return '-' + formater(-n, notation);
  if (n < 1000) {
    if (n < 10 && n % 1 !== 0) return arrondi(n, n < 1 ? 2 : 1);
    return arrondi(Math.floor(n), 0);
  }
  let exp = Math.floor(Math.log10(n));
  // log10 arrondit vers le haut juste sous une puissance de 10 (999 999,999… donnerait « 0,99 M »).
  if (10 ** exp > n) exp--;
  const palier = Math.floor(exp / 3);
  if (notation === 'suffixes' && palier < SUFFIXES.length) {
    const v = n / 10 ** (palier * 3);
    const chiffres = v >= 100 ? 1 : 2;
    return `${arrondi(Math.floor(v * 10 ** chiffres) / 10 ** chiffres, chiffres)} ${SUFFIXES[palier]}`;
  }
  const mantisse = n / 10 ** exp;
  return `${arrondi(Math.floor(mantisse * 100) / 100, 2)}e${exp}`;
}

/** Formate une durée en secondes : 3 h 12 min, 45 s. */
export function formaterDuree(s: number): string {
  if (!Number.isFinite(s) || s < 0) return '—';
  if (s < 1) return 'instantané';
  if (s < 60) return `${Math.floor(s)} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ${Math.floor(s % 60)} s`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h} h ${m % 60} min`;
  const j = Math.floor(h / 24);
  if (j > 3650) return 'une éternité';
  return `${j} j ${h % 24} h`;
}

/** Multiplicateur lisible : ×1,50 ; ×12,3 k. */
export function formaterMult(n: number, notation: Notation = 'suffixes'): string {
  if (n < 1000) return `×${arrondi(n, n < 10 ? 2 : 1)}`;
  return `×${formater(n, notation)}`;
}

/** Somme d'une suite géométrique : coût de k achats à partir du prix p, raison r. */
export function sommeGeo(p: number, r: number, k: number): number {
  if (k <= 0) return 0;
  return r === 1 ? p * k : (p * (r ** k - 1)) / (r - 1);
}

/** Nombre maximal d'achats abordables dans une suite géométrique. */
export function maxAbordable(budget: number, p: number, r: number): number {
  if (budget < p) return 0;
  if (r === 1) return Math.floor(budget / p);
  return Math.max(0, Math.floor(Math.log((budget * (r - 1)) / p + 1) / Math.log(r)));
}
