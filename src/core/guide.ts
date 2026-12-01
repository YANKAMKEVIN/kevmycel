import type { Bilan } from './bilan';
import { devis } from './economie';
import type { EtatJeu } from './types';

/** Ce que la main fantôme désigne : le grand champignon, puis le bouton de la première Hyphe. */
export type EtapeGuide = 'champignon' | 'hyphe';

/** Une règle à la fois, dite en une phrase pendant que le joueur fait le geste. */
export const CONSIGNES: Record<EtapeGuide, string> = {
  champignon: 'Touche le grand champignon pour récolter tes premiers nutriments.',
  hyphe: 'Fais pousser une Hyphe : elle récolte pour toi, même quand tu ne touches à rien.',
};

/** Vrai dès que le joueur a montré qu’il sait jouer : une Hyphe, ou n’importe quelle étape plus lointaine. */
function sait(e: EtatJeu): boolean {
  return e.achetes.some((n) => n > 0) || e.sporulations > 0 || e.floraisons > 0 || e.renouveaux > 0 || e.fini;
}

/**
 * Étape du premier geste guidé, ou null quand il n’y a plus rien à montrer.
 * D’abord une pulsation sur le champignon ; ensuite la première Hyphe, dès qu’elle est abordable
 * (sinon on continue de montrer le champignon, qui rapporte de quoi la payer).
 */
export function etapeGuide(e: EtatJeu, b: Bilan): EtapeGuide | null {
  if (e.guideFait || sait(e)) return null;
  if (e.stats.clics === 0) return 'champignon';
  return devis(e, b, 0, 1).cout <= e.nutriments ? 'hyphe' : 'champignon';
}

/** Comme `etapeGuide`, mais retient dans la partie que le guide est terminé : il ne reviendra pas. */
export function suivreGuide(e: EtatJeu, b: Bilan): EtapeGuide | null {
  const etape = etapeGuide(e, b);
  if (etape === null && !e.guideFait) e.guideFait = true;
  return etape;
}
