import type { Talent } from '../types';

/** L'arbre des spores : talents achetés avec des spores, perdus à la Floraison. */
export const TALENTS: readonly Talent[] = [
  { id: 'germe', nom: 'Germe', texte: 'Toute la production ×3.', cout: 1, effets: [{ type: 'multTous', x: 3 }], parents: [], col: 2, ligne: 0 },
  { id: 'filament', nom: 'Filament vif', texte: 'Hyphes ×5.', cout: 2, effets: [{ type: 'multTier', tier: 0, x: 5 }], parents: ['germe'], col: 1, ligne: 1 },
  { id: 'memoire', nom: 'Mémoire du sol', texte: 'Chaque cycle commence avec 1 000 nutriments.', cout: 2, effets: [{ type: 'depart', nutriments: 1e3 }], parents: ['germe'], col: 2, ligne: 1 },
  { id: 'vigueur', nom: 'Vigueur', texte: 'Les pulsations ×10.', cout: 3, effets: [{ type: 'clicMult', x: 10 }], parents: ['germe'], col: 3, ligne: 1 },
  { id: 'tisserand', nom: 'Tisserand', texte: 'Rhizomorphes et Sclérotes ×4.', cout: 5, effets: [{ type: 'multTier', tier: 1, x: 4 }, { type: 'multTier', tier: 2, x: 4 }], parents: ['filament'], col: 0, ligne: 2 },
  { id: 'pluie', nom: 'Pluie de spores', texte: 'Spores gagnées ×1,5.', cout: 6, effets: [{ type: 'spores', x: 1.5 }], parents: ['memoire'], col: 2, ligne: 2 },
  { id: 'patience', nom: 'Patience', texte: 'La production grandit avec la durée du cycle : +100 % par heure, jusqu’à ×6.', cout: 8, effets: [{ type: 'temps', parHeureMax: 6 }], parents: ['vigueur'], col: 4, ligne: 2 },
  { id: 'nocturne', nom: 'Floraison nocturne', texte: 'Carpophores et Cercles des fées ×6.', cout: 15, effets: [{ type: 'multTier', tier: 3, x: 6 }, { type: 'multTier', tier: 4, x: 6 }], parents: ['tisserand'], col: 0, ligne: 3 },
  { id: 'lucidite', nom: 'Lucidité', texte: 'Lucioles 50 % plus fréquentes et plus fortes.', cout: 12, effets: [{ type: 'luciole', frequence: 0.5, puissance: 0.5 }], parents: ['pluie'], col: 1, ligne: 3 },
  { id: 'heritage', nom: 'Héritage', texte: 'Chaque cycle commence avec 1 million de nutriments.', cout: 20, effets: [{ type: 'depart', nutriments: 1e6 }], parents: ['pluie'], col: 3, ligne: 3 },
  { id: 'colonie', nom: 'Colonie royale', texte: 'Le bonus tous les 10 achats gagne +0,3.', cout: 25, effets: [{ type: 'palier', plus: 0.3 }], parents: ['patience'], col: 4, ligne: 3 },
  { id: 'abysse', nom: 'Racines de l’abysse', texte: 'Bosquets et Racines-mères ×8.', cout: 60, effets: [{ type: 'multTier', tier: 5, x: 8 }, { type: 'multTier', tier: 6, x: 8 }], parents: ['nocturne'], col: 0, ligne: 4 },
  { id: 'essaimage', nom: 'Essaimage', texte: 'Spores gagnées ×2.', cout: 50, effets: [{ type: 'spores', x: 2 }], parents: ['lucidite', 'heritage'], col: 2, ligne: 4 },
  { id: 'fertile', nom: 'Spores fertiles', texte: 'Chaque spore non dépensée donne +2 % de plus.', cout: 40, effets: [{ type: 'sporeBonus', plus: 0.02 }], parents: ['colonie'], col: 4, ligne: 4 },
  { id: 'battement', nom: 'Battement profond', texte: 'Cœurs sylvestres ×20.', cout: 200, effets: [{ type: 'multTier', tier: 7, x: 20 }], parents: ['abysse'], col: 0, ligne: 5 },
  { id: 'symbiose', nom: 'Symbiose', texte: 'Toute la production ×10.', cout: 150, effets: [{ type: 'multTous', x: 10 }], parents: ['essaimage'], col: 2, ligne: 5 },
  { id: 'jardinier', nom: 'Jardinier invisible', texte: 'Achète les étages tout seul.', cout: 100, effets: [{ type: 'auto', quoi: 'producteurs' }], parents: ['fertile'], col: 4, ligne: 5 },
  { id: 'dormance', nom: 'Dormance', texte: 'Absence : +8 h de plafond et +25 % d’efficacité.', cout: 500, effets: [{ type: 'horsLigne', heures: 8, efficacite: 0.25 }], parents: ['battement', 'symbiose'], col: 1, ligne: 6 },
  { id: 'eclosion', nom: 'Éclosion', texte: 'Production élevée à la puissance 1,01.', cout: 1000, effets: [{ type: 'exposant', plus: 0.01 }], parents: ['symbiose', 'jardinier'], col: 3, ligne: 6 },
  { id: 'gardien', nom: 'Gardien des savoirs', texte: 'Achète les améliorations tout seul.', cout: 3000, effets: [{ type: 'auto', quoi: 'ameliorations' }], parents: ['dormance'], col: 1, ligne: 7 },
  { id: 'mycorhize', nom: 'Grande mycorhize', texte: 'Toute la production ×100.', cout: 5000, effets: [{ type: 'multTous', x: 100 }], parents: ['eclosion'], col: 3, ligne: 7 },
];

export const TALENT_PAR_ID: ReadonlyMap<string, Talent> = new Map(TALENTS.map((t) => [t.id, t]));
