import type { RapportAbsence } from '../core/horsligne';
import { formater, formaterDuree } from '../core/nombres';
import type { EtatJeu } from '../core/types';
import { h } from './dom';

/** Fenêtres modales : confirmation, retour d’absence, fin du jeu. */
export class Modales {
  private couche = h('div', { class: 'modale-fond cache', role: 'presentation' });
  /** Ce que fait Échap (Annuler, Reprendre, Continuer) dans la fenêtre ouverte. */
  private surEchap: (() => void) | null = null;
  /** Élément qui avait le focus avant l’ouverture : il le retrouve à la fermeture. */
  private focusAvant: HTMLElement | null = null;

  /** `changement` est appelé à chaque ouverture et fermeture (le fond devient inerte, puis ne l’est plus). */
  constructor(parent: HTMLElement, private changement: () => void = () => {}) {
    parent.append(this.couche);
    // Écoute sur le document : la touche agit même si le focus est sorti de la fenêtre (clic sur le fond).
    document.addEventListener('keydown', (ev) => { if (this.ouverte) this.clavier(ev); });
  }

  private ouvrir(contenu: HTMLElement, surEchap: () => void, classe = ''): void {
    // Une fenêtre en remplace une autre (retour d’absence pendant une confirmation) :
    // l’ancienne est refermée proprement, sa promesse éventuelle répond « non ».
    const avant = this.ouverte ? this.focusAvant : document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (this.ouverte) this.surEchap?.();
    this.focusAvant = avant;
    this.surEchap = surEchap;
    this.couche.className = `modale-fond ${classe}`;
    this.couche.replaceChildren(contenu);
    this.changement();
    contenu.querySelector<HTMLButtonElement>('button.principal')?.focus();
  }

  fermer(): void {
    this.surEchap = null;
    this.couche.className = 'modale-fond cache';
    this.couche.replaceChildren();
    // Le fond redevient actif avant d’y rendre le focus (un élément inerte ne peut pas le recevoir).
    this.changement();
    const f = this.focusAvant;
    this.focusAvant = null;
    if (f?.isConnected) f.focus();
  }

  /** Échap ferme la fenêtre ; Tab reste piégé dans ses boutons. */
  private clavier(ev: KeyboardEvent): void {
    if (ev.key === 'Escape') {
      ev.preventDefault();
      this.surEchap?.();
      return;
    }
    if (ev.key !== 'Tab') return;
    const boutons = [...this.couche.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
    const premier = boutons[0];
    const dernier = boutons[boutons.length - 1];
    if (!premier || !dernier) return;
    const actif = document.activeElement;
    if (ev.shiftKey && (actif === premier || !this.couche.contains(actif))) {
      ev.preventDefault();
      dernier.focus();
    } else if (!ev.shiftKey && (actif === dernier || !this.couche.contains(actif))) {
      ev.preventDefault();
      premier.focus();
    }
  }

  /** Comme Échap : ce que fait la fenêtre ouverte (Annuler, Reprendre, Continuer). Bouton retour de l'appli. */
  echap(): void {
    this.surEchap?.();
  }

  get ouverte(): boolean {
    return !this.couche.classList.contains('cache');
  }

  confirmer(titre: string, texte: string, ok: string): Promise<boolean> {
    return new Promise((resoudre) => {
      let repondu = false;
      const fin = (v: boolean) => {
        if (repondu) return;
        repondu = true;
        this.fermer();
        resoudre(v);
      };
      this.ouvrir(h('div', { class: 'modale', role: 'dialog', 'aria-modal': 'true', 'aria-label': titre },
        h('h2', {}, titre), h('p', {}, texte),
        h('div', { class: 'boutons' },
          h('button', { class: 'secondaire', onclick: () => fin(false) }, 'Annuler'),
          h('button', { class: 'principal', 'data-testid': 'confirmer', onclick: () => fin(true) }, ok))), () => fin(false));
    });
  }

  absence(r: RapportAbsence, e: EtatJeu): void {
    const f = (n: number) => formater(n, e.options.notation);
    const plafonne = r.comptees < r.secondes;
    this.ouvrir(h('div', { class: 'modale absence', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Pendant ton absence' },
      h('h2', {}, 'Pendant ton absence'),
      h('p', {}, `Tu es parti ${formaterDuree(r.secondes)}. Le réseau a continué de pousser à ${Math.round(r.efficacite * 100)} % de sa vitesse${plafonne ? ` pendant ${formaterDuree(r.comptees)} (plafond atteint)` : ''}.`),
      h('p', { class: 'gros' }, `+${f(r.gain)} nutriments`),
      h('div', { class: 'boutons' }, h('button', { class: 'principal', onclick: () => this.fermer() }, 'Reprendre'))), () => this.fermer());
  }

  fin(e: EtatJeu, continuer: () => void): void {
    const j = e.stats.jalons;
    const suite = () => { this.fermer(); continuer(); };
    const etapes: [string, string][] = [
      ['Première spore', 'sporulation'],
      ['Première Floraison', 'floraison'],
      ['Premier Renouveau', 'renouveau'],
      ['Éveil de l’Arbre-Monde', 'eveil'],
    ];
    this.ouvrir(h('div', { class: 'modale fin file', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'L’Arbre-Monde s’éveille' },
      h('p', { class: 'surtitre', style: '--i:0' }, 'Fin'),
      h('h2', { style: '--i:1' }, 'L’Arbre-Monde s’éveille'),
      h('p', { style: '--i:2' }, 'Sous chaque forêt, chaque prairie et chaque ville, un seul réseau respire désormais. Il se souvient de tous les fils que tu as tissés, du premier Hyphe jusqu’au dernier Renouveau. Merci d’avoir joué.'),
      h('dl', { class: 'stats', style: '--i:3' }, ...etapes.flatMap(([nom, k]) => (j[k] !== undefined ? [h('dt', {}, nom), h('dd', {}, formaterDuree(j[k] ?? 0))] : [])),
        h('dt', {}, 'Nutriments récoltés'), h('dd', {}, formater(e.totalTout, e.options.notation)),
        h('dt', {}, 'Lucioles attrapées'), h('dd', {}, String(e.stats.lucioles))),
      // En dernier : ce qui attend encore le joueur.
      h('div', { class: 'boutons', style: '--i:4' }, h('button', { class: 'principal', onclick: suite }, 'Continuer à faire pousser'))), suite, 'fin-fond');
  }
}
