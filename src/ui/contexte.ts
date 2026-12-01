import type { Reussite } from '../core/eloge';
import { formater, formaterMult } from '../core/nombres';
import type { Session } from '../session';
import type { Son } from './son';

/** Ce que chaque panneau reçoit pour lire l’état, agir et prévenir l’interface. */
export interface Contexte {
  s: Session;
  son: Son;
  notifier(message: string, genre?: 'info' | 'succes' | 'prestige' | 'alerte'): void;
  confirmer(titre: string, texte: string, ok: string): Promise<boolean>;
  /** Fête une réussite (recommencement, épreuve) : carte posée sur la scène, à appeler une fois l’action faite. */
  feter(r: Reussite): void;
  /** À appeler après une action : recalcule et force un rafraîchissement complet. */
  agir(): void;
}

export interface Panneau {
  id: string;
  titre: string;
  icone: string;
  racine: HTMLElement;
  visible(): boolean;
  /** Indique qu’il y a quelque chose à faire dans ce panneau (pastille sur l’onglet). */
  alerte(): boolean;
  maj(): void;
  /** Pourquoi ce bouton indisponible du panneau ne répond pas (null : pas de raison à donner). */
  refus?(b: HTMLElement): string | null;
}

export const fmt = (c: Contexte, n: number): string => formater(n, c.s.e.options.notation);
export const fmtMult = (c: Contexte, n: number): string => formaterMult(n, c.s.e.options.notation);
/** Monnaies du jeu, au singulier et au pluriel (l’ambre ne se compte pas). */
export const UNITES = {
  nutriments: ['nutriment', 'nutriments'],
  spores: ['spore', 'spores'],
  ambre: ['ambre', 'ambre'],
  graines: ['graine d’éternité', 'graines d’éternité'],
} as const;

/** Raison courte d’un achat refusé : ce qu’il manque, dans la monnaie du bouton, et pour quoi. */
export function manque(c: Contexte, n: number, unite: keyof typeof UNITES, pour = ''): string {
  const m = Math.max(0, n);
  return `Il manque ${fmt(c, m)} ${UNITES[unite][m >= 2 ? 1 : 0]}${pour ? ` pour ${pour}` : ''}.`;
}
