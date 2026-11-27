import { formater, formaterMult } from '../core/nombres';
import type { Session } from '../session';
import type { Son } from './son';

/** Ce que chaque panneau reçoit pour lire l’état, agir et prévenir l’interface. */
export interface Contexte {
  s: Session;
  son: Son;
  notifier(message: string, genre?: 'info' | 'succes' | 'prestige' | 'alerte'): void;
  confirmer(titre: string, texte: string, ok: string): Promise<boolean>;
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
}

export const fmt = (c: Contexte, n: number): string => formater(n, c.s.e.options.notation);
export const fmtMult = (c: Contexte, n: number): string => formaterMult(n, c.s.e.options.notation);
