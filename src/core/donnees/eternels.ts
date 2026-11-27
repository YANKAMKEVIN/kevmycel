import type { Eternel } from '../types';

/** Graines d’éternité : achats permanents du Renouveau. Le dernier éveille l’Arbre-Monde. */
export const ETERNELS: readonly Eternel[] = [
  { id: 'racines', nom: 'Racines éternelles', texte: 'Toute la production ×1 million, pour toujours.', cout: 1, effets: [{ type: 'multTous', x: 1e6 }] },
  { id: 'fleuraison', nom: 'Saisons qui tournent', texte: 'Débloque la Floraison automatique.', cout: 2, effets: [{ type: 'auto', quoi: 'floraison' }] },
  { id: 'souvenir', nom: 'Souvenir des spores', texte: 'L’arbre des spores reste après une Floraison.', cout: 3, effets: [{ type: 'garderTalents' }] },
  { id: 'horloge', nom: 'Horloge des pierres', texte: 'Absence : +24 h de plafond, efficacité totale.', cout: 4, effets: [{ type: 'horsLigne', heures: 24, efficacite: 1 }] },
  { id: 'printemps', nom: 'Printemps perpétuel', texte: 'Ambre gagnée ×3.', cout: 5, effets: [{ type: 'ambre', x: 3 }] },
  { id: 'source', nom: 'Source vive', texte: 'Production élevée à la puissance +0,02.', cout: 8, effets: [{ type: 'exposant', plus: 0.02 }] },
  { id: 'semences', nom: 'Semences d’étoile', texte: 'Graines gagnées ×2.', cout: 12, effets: [{ type: 'graines', x: 2 }] },
  { id: 'chant', nom: 'Chant de la canopée', texte: 'Spores ×100 et ambre ×5.', cout: 20, effets: [{ type: 'spores', x: 100 }, { type: 'ambre', x: 5 }] },
  { id: 'eveil', nom: 'Éveil de l’Arbre-Monde', texte: 'Le réseau entier se souvient de son nom. Il faut avoir surmonté les 8 épreuves.', cout: 100, effets: [{ type: 'eveil' }], requiertDefis: 8 },
];

export const ETERNEL_PAR_ID: ReadonlyMap<string, Eternel> = new Map(ETERNELS.map((e) => [e.id, e]));
