import type { Defi } from '../types';

/**
 * Les épreuves : un cycle joué sous contrainte. Atteindre l’objectif (nutriments du cycle)
 * accorde une récompense permanente. Une nouvelle épreuve se dévoile à chaque Floraison.
 */
export const DEFIS: readonly Defi[] = [
  { id: 'secheresse', nom: 'Sécheresse', texte: 'Toute la production est divisée par 1 000.', objectif: 1e30, recompense: 'Hyphes et Rhizomorphes ×50.', effets: [{ type: 'multTier', tier: 0, x: 50 }, { type: 'multTier', tier: 1, x: 50 }] },
  { id: 'monoculture', nom: 'Monoculture', texte: 'Seuls les quatre premiers étages poussent.', objectif: 1e33, recompense: 'Les quatre étages supérieurs ×10.', effets: [4, 5, 6, 7].map((tier) => ({ type: 'multTier' as const, tier, x: 10 })) },
  { id: 'racinesNues', nom: 'Racines nues', texte: 'Aucune amélioration n’est disponible.', objectif: 1e36, recompense: 'Toute la production ×100.', effets: [{ type: 'multTous', x: 100 }] },
  { id: 'hiver', nom: 'Hiver long', texte: 'Ni pulsations ni lucioles. Le froid ralentit tout de moitié.', objectif: 1e45, recompense: 'Absence : +12 h de plafond.', effets: [{ type: 'horsLigne', heures: 12, efficacite: 0.15 }] },
  { id: 'brouillard', nom: 'Brouillard', texte: 'Les spores et l’arbre des spores n’ont plus d’effet.', objectif: 1e55, recompense: 'Chaque spore non dépensée donne +2 % de plus.', effets: [{ type: 'sporeBonus', plus: 0.02 }] },
  { id: 'parasite', nom: 'Parasite', texte: 'Les prix montent bien plus vite.', objectif: 1e65, recompense: 'Tous les prix montent 3 % moins vite.', effets: [0, 1, 2, 3, 4, 5, 6, 7].map((tier) => ({ type: 'croissance' as const, tier, x: 0.97 })) },
  { id: 'nuit', nom: 'Nuit sans fin', texte: 'La production est élevée à la puissance 0,8.', objectif: 1e80, recompense: 'Production élevée à la puissance +0,01.', effets: [{ type: 'exposant', plus: 0.01 }] },
  { id: 'grandeSecheresse', nom: 'Grande sécheresse', texte: 'Sécheresse et Racines nues à la fois.', objectif: 1e100, recompense: 'Ambre gagnée ×2.', effets: [{ type: 'ambre', x: 2 }] },
];

export const DEFI_PAR_ID: ReadonlyMap<string, Defi> = new Map(DEFIS.map((d) => [d.id, d]));
