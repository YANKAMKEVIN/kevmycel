/**
 * Géométrie des hyphes de l’habillage (écran titre, onglets) : tracés SVG déterministes, sans DOM,
 * calculés une fois par mise en page (jamais dans la boucle d’image).
 */
export interface Point { x: number; y: number }
export interface Rect { left: number; top: number; width: number; height: number }

export interface Trace {
  /** Attribut `d` du chemin SVG. */
  d: string;
  /** Points du fil par lesquels la courbe passe vraiment : on y greffe les rameaux. */
  noeuds: Point[];
}

/** `vers` : le fil qui pousse jusqu’au bouton ; `libre` : un fil du réseau ; `rameau` : une branche greffée sur un fil. */
export type RoleHyphe = 'vers' | 'libre' | 'rameau';
export interface Hyphe { d: string; role: RoleHyphe; bout: Point }

/** Dessin du spécimen : boîte de vue du SVG, et abscisse du pied (là où le mycélium part sous terre). */
export const VUE_SPECIMEN = { largeur: 340, hauteur: 240, pied: 232 } as const;

/** Générateur déterministe (mulberry32) : le réseau est le même d’une visite à l’autre. */
export function hasard(graine: number): () => number {
  let s = graine >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const arrondi = (n: number): number => Math.round(n * 10) / 10;
const pt = (p: Point): string => `${arrondi(p.x)} ${arrondi(p.y)}`;

/**
 * Fil sinueux de `a` vers `b` : `troncons` courbes quadratiques raccordées en douceur. L’écart latéral
 * (au plus `ampleur` fois la longueur) s’annule aux deux bouts : le fil part de `a` et arrive en `b`, exactement.
 */
export function tracerHyphe(a: Point, b: Point, alea: () => number, ampleur = 0.12, troncons = 4): Trace {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const longueur = Math.hypot(dx, dy);
  const n = Math.max(2, Math.round(troncons));
  const controles: Point[] = [];
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const ecart = longueur === 0 ? 0 : (alea() - 0.5) * 2 * ampleur * longueur * Math.sin(Math.PI * t);
    controles.push({ x: a.x + dx * t - (dy / (longueur || 1)) * ecart, y: a.y + dy * t + (dx / (longueur || 1)) * ecart });
  }
  let d = `M${pt(a)}`;
  const noeuds: Point[] = [];
  controles.forEach((c, i) => {
    const suivant = controles[i + 1];
    const fin = suivant ? { x: (c.x + suivant.x) / 2, y: (c.y + suivant.y) / 2 } : b;
    if (suivant) noeuds.push(fin);
    d += ` Q${pt(c)} ${pt(fin)}`;
  });
  return { d, noeuds };
}

/** Où le pied du spécimen touche le sol, à l’écran : le SVG est ajusté en hauteur, centré, posé en bas de sa boîte. */
export function piedSpecimen(boite: Rect): Point {
  const echelle = Math.min(boite.width / VUE_SPECIMEN.largeur, boite.height / VUE_SPECIMEN.hauteur);
  const marge = (boite.width - VUE_SPECIMEN.largeur * echelle) / 2;
  return { x: boite.left + marge + VUE_SPECIMEN.pied * echelle, y: boite.top + boite.height };
}

/**
 * Réseau du sol de l’écran titre, dans un rectangle `largeur` × `hauteur` : un fil part du pied du spécimen
 * (`origine`, en haut du sol) et pousse jusqu’au bouton (`cible`) ; les autres s’étalent en éventail et se ramifient.
 */
export function reseauTitre(largeur: number, hauteur: number, origine: Point, cible: Point, graine = 11): Hyphe[] {
  const alea = hasard(graine);
  const hyphes: Hyphe[] = [{ d: tracerHyphe(origine, cible, alea, 0.17, 5).d, role: 'vers', bout: cible }];
  const fils = largeur > hauteur * 2.2 ? 9 : 7;
  for (let i = 0; i < fils; i++) {
    const bout: Point = {
      x: Math.min(largeur - 6, Math.max(6, largeur * (0.04 + (0.92 * (i + 0.2 + alea() * 0.6)) / fils))),
      y: hauteur * (0.34 + alea() * 0.6),
    };
    const fil = tracerHyphe(origine, bout, alea, 0.14, 5);
    hyphes.push({ d: fil.d, role: 'libre', bout });
    // Un ou deux rameaux, greffés sur un nœud du fil (la courbe y passe vraiment).
    const rameaux = 1 + (alea() < 0.5 ? 1 : 0);
    for (let k = 0; k < rameaux; k++) {
      const depart = fil.noeuds[1 + Math.floor(alea() * (fil.noeuds.length - 1))] ?? bout;
      const portee = Math.min(largeur, hauteur) * (0.16 + alea() * 0.2);
      const angle = Math.PI * (0.15 + alea() * 0.7);
      const fin: Point = {
        x: Math.min(largeur - 4, Math.max(4, depart.x + Math.cos(angle) * portee * (alea() < 0.5 ? -1 : 1))),
        y: Math.min(hauteur - 4, depart.y + Math.sin(angle) * portee),
      };
      hyphes.push({ d: tracerHyphe(depart, fin, alea, 0.18, 3).d, role: 'rameau', bout: fin });
    }
  }
  return hyphes;
}

/**
 * Fil d’un onglet, dans une boîte 100 × 100 étirée sur le bouton : il descend du tronc commun (en haut),
 * longe l’onglet et se glisse sous son nom. Au repos il n’en montre que l’amorce ; il pousse jusqu’au bout
 * vers l’onglet touché ou ouvert.
 */
export const FIL_ONGLET = 'M9 0 C3 26 3 62 13 82 C22 97 62 96 91 88';
/** Nœud lumineux au bout du fil de l’onglet (un trait de longueur nulle, à bout rond). */
export const NOEUD_ONGLET = 'M91 88 h0.01';
