import { type Bilan, calculerBilan } from './core/bilan';
import { nps } from './core/economie';
import { nouvelEtat } from './core/etat';
import { rattraper, type RapportAbsence } from './core/horsligne';
import { type Evenement, pas } from './core/moteur';
import { charger, sauvegarder, type Stockage } from './core/sauvegarde';
import type { EtatJeu } from './core/types';

/** Pas de simulation fixe (secondes) : la logique tourne à 10 Hz, l’affichage à la fréquence de l’écran. */
export const PAS = 0.1;
const AUTOSAUVEGARDE = 15;

export type Ecouteur = (ev: Evenement) => void;

/** Possède l’état du jeu, le fait avancer et le sauvegarde. Aucune dépendance au rendu. */
export class Session {
  e: EtatJeu;
  bilan: Bilan;
  nps = 0;
  absence: RapportAbsence | null = null;
  sourceChargement: 'nouvelle' | 'principale' | 'secours' = 'nouvelle';
  private reste = 0;
  private depuisSauvegarde = 0;
  private ecouteurs: Ecouteur[] = [];

  constructor(private stockage: Stockage | null, maintenant = Date.now()) {
    const lu = stockage ? charger(stockage, maintenant) : null;
    this.e = lu?.etat ?? nouvelEtat(maintenant);
    this.sourceChargement = lu?.source ?? 'nouvelle';
    if (lu) {
      const ecart = (maintenant - this.e.horodatage) / 1000;
      if (ecart > 60) this.absence = rattraper(this.e, ecart);
    }
    this.e.horodatage = maintenant;
    this.bilan = calculerBilan(this.e);
    this.nps = nps(this.e, this.bilan);
  }

  ecouter(f: Ecouteur): void {
    this.ecouteurs.push(f);
  }

  emettre(evs: Evenement[]): void {
    for (const ev of evs) for (const f of this.ecouteurs) f(ev);
  }

  /** Recalcule le bilan après une action du joueur. */
  rafraichir(): void {
    this.bilan = calculerBilan(this.e);
    this.nps = nps(this.e, this.bilan);
  }

  /** Avance le temps réel écoulé (secondes), par pas fixes. */
  avancer(dt: number): void {
    this.reste += Math.min(dt, 5);
    while (this.reste >= PAS) {
      this.reste -= PAS;
      this.emettre(pas(this.e, PAS));
    }
    this.rafraichir();
    this.depuisSauvegarde += dt;
    if (this.depuisSauvegarde >= AUTOSAUVEGARDE) this.sauver();
  }

  sauver(maintenant = Date.now()): boolean {
    this.depuisSauvegarde = 0;
    this.e.horodatage = maintenant;
    return this.stockage ? sauvegarder(this.stockage, this.e, maintenant) : false;
  }

  /** Remplace l’état (import, remise à zéro). */
  remplacer(e: EtatJeu): void {
    this.e = e;
    this.rafraichir();
    this.sauver();
  }
}
