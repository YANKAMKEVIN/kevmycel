/** Icônes vectorielles dessinées à la main : un trait commun, lueur via CSS. */
const svg = (corps: string, vb = '0 0 48 48') =>
  `<svg viewBox="${vb}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${corps}</svg>`;

export const ICONES_TIERS: readonly string[] = [
  // Hyphe : fils qui se ramifient
  svg('<path d="M6 40c8-4 10-12 18-16s12-4 18-16"/><path d="M16 30c-2-6 0-10 4-14"/><path d="M28 22c6 2 10 8 10 14"/><circle cx="42" cy="8" r="2.5" fill="currentColor"/>'),
  // Rhizomorphe : cordes tressées
  svg('<path d="M6 12c10 0 10 8 18 8s8-8 18-8"/><path d="M6 24c10 0 10 8 18 8s8-8 18-8"/><path d="M6 36c10 0 10 8 18 8s8-8 18-8"/>'),
  // Sclérote : noyau dense
  svg('<path d="M24 6c10 0 16 8 16 18s-7 18-16 18S8 34 8 24 14 6 24 6z"/><path d="M17 20c3-3 8-4 12-1M15 28c4 3 11 4 17 0"/><circle cx="24" cy="24" r="2" fill="currentColor"/>'),
  // Carpophore : champignon
  svg('<path d="M6 24c0-10 8-16 18-16s18 6 18 16z"/><path d="M19 24v14c0 3 10 3 10 0V24"/><circle cx="16" cy="16" r="2" fill="currentColor"/><circle cx="30" cy="14" r="2.4" fill="currentColor"/>'),
  // Cercle des fées : anneau de petits chapeaux
  svg('<ellipse cx="24" cy="30" rx="18" ry="8"/><path d="M8 28c0-4 6-4 6 0M20 24c0-4 6-4 6 0M34 28c0-4 6-4 6 0M14 36c0-4 6-4 6 0M28 36c0-4 6-4 6 0"/><circle cx="24" cy="10" r="3" fill="currentColor"/>'),
  // Bosquet symbiote : trois arbres liés
  svg('<path d="M12 40V24M24 40V16M36 40V24"/><path d="M12 24c-6 0-6-10 0-10s6 10 0 10zM24 16c-7 0-7-12 0-12s7 12 0 12zM36 24c-6 0-6-10 0-10s6 10 0 10z"/><path d="M6 42c6-3 12 3 18 0s12 3 18 0"/>'),
  // Racine-mère : chêne et racines
  svg('<path d="M24 26V8"/><path d="M14 12c0-6 20-6 20 0 6 2 4 10-2 10H16c-6 0-8-8-2-10z"/><path d="M24 26c0 6-10 8-14 16M24 26c0 6 10 8 14 16M24 26v16"/>'),
  // Cœur sylvestre : cœur-feuille
  svg('<path d="M24 42S6 30 6 18c0-6 4-10 9-10 4 0 7 2 9 6 2-4 5-6 9-6 5 0 9 4 9 10 0 12-18 24-18 24z"/><path d="M24 14v22M24 22l-6-4M24 28l6-4"/>'),
];

export const ICONE_NUTRIMENT = svg('<path d="M24 6c8 10 14 16 14 24a14 14 0 0 1-28 0c0-8 6-14 14-24z"/><path d="M18 32c0 3 3 6 6 6"/>');
export const ICONE_SPORE = svg('<circle cx="24" cy="24" r="7"/><circle cx="10" cy="12" r="3"/><circle cx="38" cy="12" r="3"/><circle cx="10" cy="36" r="3"/><circle cx="38" cy="36" r="3"/><circle cx="24" cy="6" r="2"/><circle cx="24" cy="42" r="2"/>');
export const ICONE_AMBRE = svg('<path d="M24 4l14 10v20L24 44 10 34V14z"/><path d="M24 4v40M10 14l28 20M38 14L10 34" opacity=".5"/>');
export const ICONE_GRAINE = svg('<path d="M24 4l4 14 14 6-14 6-4 14-4-14-14-6 14-6z"/>');
export const ICONE_LUCIOLE = svg('<ellipse cx="24" cy="28" rx="7" ry="10" fill="currentColor"/><path d="M17 22c-8-6-12-2-10 2s8 4 10 2M31 22c8-6 12-2 10 2s-8 4-10 2"/><path d="M21 12l-3-6M27 12l3-6"/>');
export const ICONE_EPREUVE = svg('<path d="M24 4l16 6v12c0 10-7 18-16 22C15 40 8 32 8 22V10z"/><path d="M17 24l5 5 9-10"/>');
export const ICONE_SUCCES = svg('<path d="M14 6h20v10a10 10 0 0 1-20 0z"/><path d="M14 10H6c0 8 4 10 8 10M34 10h8c0 8-4 10-8 10M24 26v8M16 42h16M18 34h12v8H18z"/>');
export const ICONE_OPTIONS = svg('<circle cx="24" cy="24" r="6"/><path d="M24 4v6M24 38v6M4 24h6M38 24h6M10 10l4 4M34 34l4 4M10 38l4-4M34 14l4-4"/>');
export const ICONE_SAVOIR = svg('<path d="M8 10c6-2 12-2 16 2 4-4 10-4 16-2v28c-6-2-12-2-16 2-4-4-10-4-16-2z"/><path d="M24 12v28"/>');
