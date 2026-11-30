/** Bouton retour d'Android (et glisser du bord gauche sur iOS) : ce qu'il fait selon l'écran (logique pure, testée). */
export type ActionRetour = 'quitter' | 'fermer' | 'reseau';

export interface EtatRetour {
  /** Écran titre encore affiché. */
  titre: boolean;
  /** Une fenêtre (confirmation, retour d'absence, fin) est ouverte. */
  fenetre: boolean;
  /** Onglet affiché ('reseau', 'savoirs', 'options'…). */
  onglet: string;
}

/**
 * Une fenêtre ouverte se ferme comme avec Échap (Annuler, Reprendre, Continuer). Sur un autre
 * onglet que le réseau, on revient au réseau, l'onglet principal. Depuis le réseau ou l'écran
 * titre, l'appli se ferme (la forêt est enregistrée quand l'appli passe derrière).
 */
export function actionRetour(e: EtatRetour): ActionRetour {
  if (e.fenetre) return 'fermer';
  if (e.titre) return 'quitter';
  return e.onglet === 'reseau' ? 'quitter' : 'reseau';
}
