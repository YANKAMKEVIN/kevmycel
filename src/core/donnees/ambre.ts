import type { AmeliorationAmbre } from '../types';

/** Améliorations de la Floraison, payées en ambre. Perdues au Renouveau. */
export const AMBRE: readonly AmeliorationAmbre[] = [
  { id: 'seve', nom: 'Sève ancienne', texte: 'Toute la production ×4 par niveau.', cout: 1, raison: 4, max: 60, effetsParNiveau: [{ type: 'multTous', x: 4 }] },
  { id: 'pollen', nom: 'Pollen d’ambre', texte: 'Spores gagnées ×1,6 par niveau.', cout: 2, raison: 5, max: 40, effetsParNiveau: [{ type: 'spores', x: 1.6 }] },
  { id: 'autoSpore', nom: 'Vent porteur', texte: 'Débloque la sporulation automatique.', cout: 3, raison: 0, max: 1, effetsParNiveau: [{ type: 'auto', quoi: 'sporulation' }] },
  { id: 'garde', nom: 'Gardiennes de l’humus', texte: 'Les améliorations restent après une sporulation.', cout: 5, raison: 0, max: 1, effetsParNiveau: [{ type: 'garderAmeliorations' }] },
  { id: 'eclat', nom: 'Éclat des colonies', texte: 'Le bonus tous les 10 achats gagne +0,1 par niveau.', cout: 4, raison: 3.5, max: 10, effetsParNiveau: [{ type: 'palier', plus: 0.1 }] },
  { id: 'veille', nom: 'Longue veille', texte: 'Absence : +4 h de plafond et +10 % d’efficacité par niveau.', cout: 2, raison: 3, max: 5, effetsParNiveau: [{ type: 'horsLigne', heures: 4, efficacite: 0.1 }] },
  { id: 'essaim', nom: 'Essaim d’ambre', texte: 'Lucioles +20 % de fréquence et de puissance par niveau.', cout: 3, raison: 3, max: 5, effetsParNiveau: [{ type: 'luciole', frequence: 0.2, puissance: 0.2 }] },
  { id: 'autoTalents', nom: 'Mémoire des spores', texte: 'Rachète les talents tout seul.', cout: 10, raison: 0, max: 1, effetsParNiveau: [{ type: 'auto', quoi: 'talents' }] },
  { id: 'aube', nom: 'Aube dorée', texte: 'Production élevée à la puissance +0,005 par niveau.', cout: 50, raison: 10, max: 4, effetsParNiveau: [{ type: 'exposant', plus: 0.005 }] },
];

export const AMBRE_PAR_ID: ReadonlyMap<string, AmeliorationAmbre> = new Map(AMBRE.map((a) => [a.id, a]));
