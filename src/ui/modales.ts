import type { RapportAbsence } from '../core/horsligne';
import { formater, formaterDuree } from '../core/nombres';
import type { EtatJeu } from '../core/types';
import { h } from './dom';

/** Fenêtres modales : confirmation, retour d’absence, fin du jeu. */
export class Modales {
  private couche = h('div', { class: 'modale-fond cache', role: 'presentation' });

  constructor(parent: HTMLElement) {
    parent.append(this.couche);
  }

  private ouvrir(contenu: HTMLElement, classe = ''): void {
    this.couche.className = `modale-fond ${classe}`;
    this.couche.replaceChildren(contenu);
    contenu.querySelector<HTMLButtonElement>('button.principal')?.focus();
  }

  fermer(): void {
    this.couche.className = 'modale-fond cache';
    this.couche.replaceChildren();
  }

  get ouverte(): boolean {
    return !this.couche.classList.contains('cache');
  }

  confirmer(titre: string, texte: string, ok: string): Promise<boolean> {
    return new Promise((resoudre) => {
      const fin = (v: boolean) => { this.fermer(); resoudre(v); };
      this.ouvrir(h('div', { class: 'modale', role: 'dialog', 'aria-modal': 'true', 'aria-label': titre },
        h('h2', {}, titre), h('p', {}, texte),
        h('div', { class: 'boutons' },
          h('button', { class: 'secondaire', onclick: () => fin(false) }, 'Annuler'),
          h('button', { class: 'principal', 'data-testid': 'confirmer', onclick: () => fin(true) }, ok))));
    });
  }

  absence(r: RapportAbsence, e: EtatJeu): void {
    const f = (n: number) => formater(n, e.options.notation);
    const plafonne = r.comptees < r.secondes;
    this.ouvrir(h('div', { class: 'modale absence', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Pendant ton absence' },
      h('h2', {}, 'Pendant ton absence'),
      h('p', {}, `Tu es parti ${formaterDuree(r.secondes)}. Le réseau a continué de pousser à ${Math.round(r.efficacite * 100)} % de sa vitesse${plafonne ? ` pendant ${formaterDuree(r.comptees)} (plafond atteint)` : ''}.`),
      h('p', { class: 'gros' }, `+${f(r.gain)} nutriments`),
      h('div', { class: 'boutons' }, h('button', { class: 'principal', onclick: () => this.fermer() }, 'Reprendre'))));
  }

  fin(e: EtatJeu, continuer: () => void): void {
    const j = e.stats.jalons;
    const etapes: [string, string][] = [
      ['Première spore', 'sporulation'],
      ['Première Floraison', 'floraison'],
      ['Premier Renouveau', 'renouveau'],
      ['Éveil de l’Arbre-Monde', 'eveil'],
    ];
    this.ouvrir(h('div', { class: 'modale fin', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'L’Arbre-Monde s’éveille' },
      h('p', { class: 'surtitre' }, 'Fin'),
      h('h2', {}, 'L’Arbre-Monde s’éveille'),
      h('p', {}, 'Sous chaque forêt, chaque prairie et chaque ville, un seul réseau respire désormais. Il se souvient de tous les fils que tu as tissés, du premier Hyphe jusqu’au dernier Renouveau. Merci d’avoir joué.'),
      h('dl', { class: 'stats' }, ...etapes.flatMap(([nom, k]) => (j[k] !== undefined ? [h('dt', {}, nom), h('dd', {}, formaterDuree(j[k] ?? 0))] : [])),
        h('dt', {}, 'Nutriments récoltés'), h('dd', {}, formater(e.totalTout, e.options.notation)),
        h('dt', {}, 'Lucioles attrapées'), h('dd', {}, String(e.stats.lucioles))),
      h('div', { class: 'boutons' }, h('button', { class: 'principal', onclick: () => { this.fermer(); continuer(); } }, 'Continuer à faire pousser'))), 'fin-fond');
  }
}
