/** Constantes d’équilibrage, réglées par la campagne du bot (tests/campagne.test.ts). */
export const EQ = {
  /** Nutriments du cycle requis pour la première spore. */
  seuilSpore: 1e10,
  /** Racine appliquée au rapport nutriments / seuil pour les spores. */
  racineSpore: 8,
  seuilAmbre: 1e45,
  racineAmbre: 10,
  seuilGraine: 1e200,
  racineGraine: 25,
  /** Bonus de base de chaque spore non dépensée. */
  bonusSpore: 0.02,
  /** Multiplicateur tous les 10 achats d’un même étage. */
  palierBase: 2,
  /** Raideur du prix après l’épuisement du sol. */
  epuisement: 0.35,
  /** Absence de base : 6 h à 50 %. */
  horsLigneHeures: 6,
  horsLigneEfficacite: 0.5,
  /** Lucioles : intervalle de base en secondes, durée de visibilité. */
  lucioleMin: 100,
  lucioleMax: 200,
  lucioleVisible: 14,
};
