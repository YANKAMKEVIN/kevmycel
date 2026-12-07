import { FIL_ONGLET, NOEUD_ONGLET, VUE_SPECIMEN } from './hyphes';

/**
 * Habillage « planche de mycologie » : noms latins des figures, dessin à l’encre du spécimen,
 * fil d’hyphe des onglets. Rien ici ne touche aux règles : ce ne sont que des légendes et des traits.
 */

/** Nom latin de planche de chaque étage du réseau, dans l’ordre des étages (latin de naturaliste, inventé pour le jeu). */
export const NOMS_LATINS: readonly string[] = [
  'Hypha prima',
  'Rhizomorpha funalis',
  'Sclerotium densum',
  'Carpophorum lucens',
  'Circulus nympharum',
  'Lucus symbioticus',
  'Radix matrix',
  'Cor silvestre',
];

/** Légendes numérotées du spécimen de l’écran titre (trois mots : l’accueil n’est pas un mur de texte). */
export const LEGENDES_SPECIMEN: readonly string[] = ['pileus', 'lamellæ', 'stipes'];

const SVG = 'http://www.w3.org/2000/svg';

function svg(classe: string, vue: string, corps: string, ajuste = ''): SVGSVGElement {
  const el = document.createElementNS(SVG, 'svg');
  el.setAttribute('class', classe);
  el.setAttribute('viewBox', vue);
  el.setAttribute('aria-hidden', 'true');
  el.setAttribute('focusable', 'false');
  if (ajuste) el.setAttribute('preserveAspectRatio', ajuste);
  el.innerHTML = corps;
  return el;
}

/** Fil d’hyphe d’un onglet : étiré sur le bouton, il pousse vers l’onglet touché (voir `.onglet .fil` dans base.css). */
export function filOnglet(): SVGSVGElement {
  return svg('fil', '0 0 100 100', `<path class="brin" pathLength="1" d="${FIL_ONGLET}"/><path class="noeud-fil" d="${NOEUD_ONGLET}"/>`, 'none');
}

/** Renvois numérotés : du point désigné sur le champignon jusqu’à sa légende, à gauche du dessin. */
const RENVOIS: readonly { de: readonly [number, number]; y: number }[] = [
  { de: [196, 62], y: 44 },
  { de: [186, 124], y: 118 },
  { de: [222, 196], y: 192 },
];

/**
 * Le spécimen de la planche : un champignon gravé à l’encre, chapeau lavé de violet, avec ses renvois
 * numérotés. Son pied touche le bas de la boîte, à l’abscisse `VUE_SPECIMEN.pied` : le mycélium lumineux
 * du sol repart de là.
 */
export function dessinSpecimen(): SVGSVGElement {
  const p = VUE_SPECIMEN.pied;
  const renvois = RENVOIS.map((r, i) =>
    `<path class="renvoi" d="M${r.de[0]} ${r.de[1]} L118 ${r.y} H22"/><circle class="point" cx="${r.de[0]}" cy="${r.de[1]}" r="2.2"/>`
    + `<text x="22" y="${r.y - 6}"><tspan class="numero">${i + 1}</tspan> ${LEGENDES_SPECIMEN[i] ?? ''}</text>`).join('');
  // Hachures d’ombre sur le flanc droit du chapeau et du pied : traits parallèles, comme une gravure.
  let hachures = '';
  for (let i = 0; i < 9; i++) hachures += `M${276 + i * 3.4} ${74 + i * 5.2} l-13 9`;
  for (let i = 0; i < 8; i++) hachures += `M${p + 15 - i * 0.3} ${140 + i * 12} l-9 5`;
  // Lames : un éventail de traits sous le chapeau, de part et d’autre du pied.
  let lames = '';
  for (let i = 0; i < 15; i++) {
    const x = p - 70 + i * 10;
    lames += `M${x} ${118 + Math.abs(i - 7) * 0.5} L${p + (x - p) * 0.24} 133`;
  }
  return svg('dessin', `0 0 ${VUE_SPECIMEN.largeur} ${VUE_SPECIMEN.hauteur}`, `
    <path class="lavis" d="M${p - 86} 112 C${p - 86} 52 ${p - 46} 16 ${p} 16 C${p + 46} 16 ${p + 86} 52 ${p + 86} 112 C${p + 50} 122 ${p - 50} 122 ${p - 86} 112Z"/>
    <path class="trait gras" d="M${p - 86} 112 C${p - 86} 52 ${p - 46} 16 ${p} 16 C${p + 46} 16 ${p + 86} 52 ${p + 86} 112"/>
    <path class="trait" d="M${p - 86} 112 C${p - 60} 124 ${p + 60} 124 ${p + 86} 112 M${p - 86} 112 C${p - 70} 136 ${p + 70} 136 ${p + 86} 112"/>
    <path class="fin" d="${lames}"/>
    <path class="trait gras" d="M${p - 15} 131 C${p - 17} 170 ${p - 20} 205 ${p - 24} 240 M${p + 15} 131 C${p + 17} 170 ${p + 20} 205 ${p + 24} 240"/>
    <path class="trait" d="M${p - 17} 152 C${p - 30} 158 ${p - 24} 168 ${p - 8} 164 C${p} 170 ${p + 10} 166 ${p + 14} 160 C${p + 28} 164 ${p + 30} 154 ${p + 17} 150"/>
    <path class="fin" d="${hachures}"/>
    <ellipse class="tache" cx="${p - 40}" cy="62" rx="11" ry="7"/><ellipse class="tache" cx="${p + 8}" cy="40" rx="9" ry="5.5"/>
    <ellipse class="tache" cx="${p + 44}" cy="76" rx="8" ry="5"/><ellipse class="tache" cx="${p - 8}" cy="88" rx="6" ry="3.8"/><ellipse class="tache" cx="${p - 62}" cy="94" rx="5" ry="3"/>
    <path class="trait" d="M${p + 62} 240 C${p + 62} 222 ${p + 60} 214 ${p + 59} 208 M${p + 73} 240 C${p + 73} 224 ${p + 74} 214 ${p + 75} 208 M${p + 47} 208 C${p + 50} 190 ${p + 84} 190 ${p + 87} 208 C${p + 76} 212 ${p + 58} 212 ${p + 47} 208Z"/>
    <path class="fin" d="M${p - 44} 240 q3 -14 -3 -24 M${p - 38} 240 q2 -10 6 -17 M${p - 52} 240 q-1 -9 -7 -14 M${p + 36} 240 q-2 -12 2 -20 M${p + 96} 240 q1 -10 6 -16 M${p + 102} 240 q0 -8 -4 -13 M14 240 q2 -9 -2 -15 M22 240 q1 -7 5 -12"/>
    ${renvois}`, 'xMidYMax meet');
}
