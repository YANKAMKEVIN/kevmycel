import type { Eloge, GenreEloge } from '../core/eloge';
import { h } from './dom';

/** Temps d’affichage de la carte avant qu’elle ne s’efface (ms). */
const DUREE = 5200;

/**
 * Carte de réussite posée sur la scène : titre, performance, gain, puis la prochaine récompense.
 * Les lignes arrivent en file (une toutes les 300 ms, voir `.file` dans grille.css) et la carte ne
 * prend aucun toucher : on continue de jouer pendant la fête.
 */
export class CarteEloge {
  private el = h('div', { class: 'eloge cache', role: 'status', 'aria-live': 'polite', 'data-testid': 'eloge' });
  private fondu = 0;
  private retrait = 0;

  constructor(parent: HTMLElement) {
    parent.append(this.el);
  }

  montrer(x: Eloge, genre: GenreEloge): void {
    window.clearTimeout(this.fondu);
    window.clearTimeout(this.retrait);
    const ligne = (classe: string, texte: string, i: number) => h('p', { class: classe, style: `--i:${i}` }, texte);
    this.el.className = `eloge file ${genre}`;
    this.el.replaceChildren(
      ligne('eloge-titre', x.titre, 0),
      ligne('eloge-performance', x.performance, 1),
      ligne('eloge-gain', x.gain, 2),
      ligne('eloge-suite', x.suite, 3),
    );
    this.fondu = window.setTimeout(() => this.el.classList.add('part'), DUREE);
    this.retrait = window.setTimeout(() => this.el.classList.add('cache'), DUREE + 600);
  }
}
