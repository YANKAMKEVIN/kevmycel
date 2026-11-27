import type { Amelioration } from '../types';
import { PRODUCTEURS } from './producteurs';

/** Trois améliorations par étage, débloquées à 10, 40 et 100 exemplaires. */
const NOMS_PAR_TIER: readonly (readonly [string, string, string])[] = [
  ['Pointes affûtées', 'Hyphes voraces', 'Toile infinie'],
  ['Cordes tressées', 'Rhizomorphes coureurs', 'Autoroutes souterraines'],
  ['Réserves d’automne', 'Noyaux denses', 'Sclérotes millénaires'],
  ['Lamelles serrées', 'Chapeaux lumineux', 'Pluie de spores dorées'],
  ['Danse de minuit', 'Cercles concentriques', 'Anneaux de lune'],
  ['Échange de sucres', 'Pacte des bouleaux', 'Bosquets jumeaux'],
  ['Racines profondes', 'Mémoire des chênes', 'Aïeule de la forêt'],
  ['Premier battement', 'Rythme des saisons', 'Cœur à l’unisson'],
];

const PALIERS = [10, 40, 100] as const;
const MULTS = [2, 3, 4] as const;

const parTier: Amelioration[] = PRODUCTEURS.flatMap((p, tier) =>
  PALIERS.map((nombre, k) => ({
    id: `${p.id}-${k + 1}`,
    nom: NOMS_PAR_TIER[tier]?.[k] ?? p.nom,
    texte: `${p.nom} ×${MULTS[k]}`,
    cout: p.cout * 10 ** (2 + k * 2 + tier * 0.4) * (k === 2 ? 1e3 : 1),
    effets: [{ type: 'multTier' as const, tier, x: MULTS[k] ?? 1 }],
    requiert: { tier, nombre },
  })),
);

const globales: Amelioration[] = [
  { id: 'pouls', nom: 'Pouls du sol', texte: 'Chaque pulsation rapporte aussi 2 % de ta production par seconde.', cout: 500, effets: [{ type: 'clic', part: 0.02 }] },
  { id: 'humus', nom: 'Humus riche', texte: 'Toute la production ×2.', cout: 2e4, effets: [{ type: 'multTous', x: 2 }] },
  { id: 'rosee', nom: 'Rosée du matin', texte: 'Les pulsations ×5.', cout: 1e5, effets: [{ type: 'clicMult', x: 5 }] },
  { id: 'lucioles1', nom: 'Appel des lucioles', texte: 'Les lucioles dorées viennent 30 % plus souvent.', cout: 5e6, effets: [{ type: 'luciole', frequence: 0.3, puissance: 0 }] },
  { id: 'colonies', nom: 'Colonies', texte: 'Le bonus tous les 10 achats d’un étage passe de ×2 à ×2,2.', cout: 1e8, effets: [{ type: 'palier', plus: 0.2 }] },
  { id: 'echo', nom: 'Écho souterrain', texte: 'Les Hyphes gagnent +1 % par Rhizomorphe possédé.', cout: 1e9, effets: [{ type: 'synergie', tier: 0, source: 1, parUnite: 0.01 }] },
  { id: 'pouls2', nom: 'Cœur battant', texte: 'Les pulsations rapportent 5 % de plus de ta production.', cout: 1e11, effets: [{ type: 'clic', part: 0.05 }] },
  { id: 'brume', nom: 'Brume nourricière', texte: 'Toute la production ×3.', cout: 1e13, effets: [{ type: 'multTous', x: 3 }] },
  { id: 'chaine', nom: 'Chaîne trophique', texte: 'Les Carpophores gagnent +2 % par Sclérote possédé.', cout: 1e16, effets: [{ type: 'synergie', tier: 3, source: 2, parUnite: 0.02 }] },
  { id: 'colonies2', nom: 'Grandes colonies', texte: 'Le bonus tous les 10 achats gagne encore +0,2.', cout: 1e20, effets: [{ type: 'palier', plus: 0.2 }] },
  { id: 'lucioles2', nom: 'Essaim d’or', texte: 'Les bonus des lucioles sont 50 % plus forts.', cout: 1e24, effets: [{ type: 'luciole', frequence: 0, puissance: 0.5 }] },
  { id: 'sevenoire', nom: 'Sève noire', texte: 'Toute la production ×10.', cout: 1e30, effets: [{ type: 'multTous', x: 10 }] },
  { id: 'resonance', nom: 'Résonance', texte: 'Les Cœurs sylvestres gagnent +3 % par Racine-mère.', cout: 1e38, effets: [{ type: 'synergie', tier: 7, source: 6, parUnite: 0.03 }] },
  { id: 'abondance', nom: 'Abondance', texte: 'Toute la production ×50.', cout: 1e50, effets: [{ type: 'multTous', x: 50 }] },
];

export const AMELIORATIONS: readonly Amelioration[] = [...globales, ...parTier].sort((a, b) => a.cout - b.cout);

export const AMELIORATION_PAR_ID: ReadonlyMap<string, Amelioration> = new Map(AMELIORATIONS.map((a) => [a.id, a]));
