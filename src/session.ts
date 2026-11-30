import { type Bilan, calculerBilan } from './core/bilan';
import { nps } from './core/economie';
import { nouvelEtat, VERSION_SAUVEGARDE } from './core/etat';
import { rattraper, type RapportAbsence } from './core/horsligne';
import { type Evenement, pas } from './core/moteur';
import { charger, sauvegarder, type Stockage, versionStockee } from './core/sauvegarde';
import type { EtatJeu } from './core/types';

/** Pas de simulation fixe (secondes) : la logique tourne à 10 Hz, l’affichage à la fréquence de l’écran. */
export const PAS = 0.1;
const AUTOSAUVEGARDE = 15;
/** En dessous de cette absence (secondes), on rejoue le temps normalement au lieu du rattrapage hors ligne. */
const SEUIL_ABSENCE = 60;

export type Ecouteur = (ev: Evenement) => void;

/** Possède l’état du jeu, le fait avancer et le sauvegarde. Aucune dépendance au rendu. */
export class Session {
  e: EtatJeu;
  bilan: Bilan;
  nps = 0;
  absence: RapportAbsence | null = null;
  sourceChargement: 'nouvelle' | 'principale' | 'secours' = 'nouvelle';
  /** Dernière sauvegarde réussie ? Faux si le stockage est absent, plein ou refusé. */
  sauvegardeOk = true;
  /**
   * Vrai si le stockage contient une partie d’une version plus récente du jeu : elle est jouée
   * mais jamais écrasée (recharger la page donne la bonne version et retrouve tout).
   */
  readonly versionFuture: boolean;
  /** Appelé une fois quand la sauvegarde se met à échouer (pour prévenir le joueur). */
  surEchecSauvegarde: (() => void) | null = null;
  private reste = 0;
  private depuisSauvegarde = 0;
  private cacheDepuis: number | null = null;
  private ecouteurs: Ecouteur[] = [];

  constructor(private stockage: Stockage | null, maintenant = Date.now()) {
    this.versionFuture = stockage ? versionStockee(stockage) > VERSION_SAUVEGARDE : false;
    const lu = stockage ? charger(stockage, maintenant) : null;
    this.e = lu?.etat ?? nouvelEtat(maintenant);
    this.sourceChargement = lu?.source ?? 'nouvelle';
    if (lu) {
      const ecart = (maintenant - this.e.horodatage) / 1000;
      // Horloge reculée (ecart < 0) : rien à rattraper, on repart simplement de maintenant.
      if (ecart > SEUIL_ABSENCE) this.absence = rattraper(this.e, ecart);
    }
    this.e.horodatage = maintenant;
    this.bilan = calculerBilan(this.e);
    this.nps = nps(this.e, this.bilan);
    // On écrit tout de suite l’horodatage à jour : si la page est tuée avant la première
    // sauvegarde automatique, la même absence serait sinon rattrapée une seconde fois.
    if (this.absence) this.sauver(maintenant);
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
    if (!(dt > 0)) return;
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
    if (this.versionFuture) return false;
    const ok = this.stockage ? sauvegarder(this.stockage, this.e, maintenant) : false;
    if (!ok && this.sauvegardeOk) this.surEchecSauvegarde?.();
    this.sauvegardeOk = ok;
    return ok;
  }

  /** L’onglet passe en arrière-plan : on note l’heure et on sauvegarde. */
  cacher(maintenant = Date.now()): void {
    this.cacheDepuis = maintenant;
    this.sauver(maintenant);
  }

  /**
   * L’onglet revient au premier plan. Une courte absence est rejouée normalement ;
   * une longue passe par le rattrapage hors ligne (plafonné). Une horloge qui recule ne donne rien.
   */
  reprendre(maintenant = Date.now()): RapportAbsence | null {
    if (this.cacheDepuis === null) return null;
    const ecart = (maintenant - this.cacheDepuis) / 1000;
    this.cacheDepuis = null;
    if (!(ecart > 0)) return null;
    if (ecart > SEUIL_ABSENCE) {
      const r = rattraper(this.e, ecart);
      this.rafraichir();
      this.sauver(maintenant);
      return r;
    }
    for (let reste = ecart; reste > 0; reste -= 5) this.avancer(Math.min(5, reste));
    return null;
  }

  /** Remplace l’état (import, remise à zéro). */
  remplacer(e: EtatJeu): void {
    this.e = e;
    this.rafraichir();
    this.sauver();
  }
}
