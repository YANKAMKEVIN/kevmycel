import type { Producteur } from '../types';

/**
 * Les huit étages du réseau. Chaque étage nourrit celui du dessous :
 * les Hyphes produisent des nutriments, les Rhizomorphes tissent des Hyphes, etc.
 */
export const PRODUCTEURS: readonly Producteur[] = [
  { id: 'hyphe', nom: 'Hyphe', lore: 'Un fil blanc plus fin qu’un cheveu, qui goûte la terre.', cout: 10, croissance: 2, taux: 1 },
  { id: 'rhizomorphe', nom: 'Rhizomorphe', lore: 'Une corde de filaments qui part à l’assaut des racines.', cout: 120, croissance: 2.6, taux: 0.2 },
  { id: 'sclerote', nom: 'Sclérote', lore: 'Un nœud de réserve, dur comme une noix, qui attend son heure.', cout: 2.5e3, croissance: 3.4, taux: 0.1 },
  { id: 'carpophore', nom: 'Carpophore', lore: 'Le chapeau qui perce l’humus et respire la lune.', cout: 8e4, croissance: 4.4, taux: 0.06 },
  { id: 'cercle', nom: 'Cercle des fées', lore: 'Un anneau parfait dans la clairière. Personne ne sait qui l’a tracé.', cout: 4e6, croissance: 5.8, taux: 0.04 },
  { id: 'bosquet', nom: 'Bosquet symbiote', lore: 'Les arbres prêtent leurs racines, le réseau leur prête sa mémoire.', cout: 3e8, croissance: 7.5, taux: 0.03 },
  { id: 'racineMere', nom: 'Racine-mère', lore: 'Un chêne de mille ans relié à chaque fil de la forêt.', cout: 5e10, croissance: 10, taux: 0.02 },
  { id: 'coeur', nom: 'Cœur sylvestre', lore: 'Il bat une fois par saison. La forêt entière l’entend.', cout: 2e13, croissance: 13, taux: 0.015 },
];

export const NB_TIERS = PRODUCTEURS.length;

/** Au-delà de ce coût, la croissance des prix s’accélère (la terre s’épuise). */
export const SEUIL_EPUISEMENT = 1e45;
