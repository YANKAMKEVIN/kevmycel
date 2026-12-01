import type { EtapeGuide } from '../core/guide';
import { basculer, h } from './dom';

/** Main qui pointe du doigt : le bout de l’index est en (29, 7) dans un carré de 64. */
const MAIN = '<svg viewBox="0 0 64 64" focusable="false"><path d="M24 30V12a5 5 0 0110 0v14l12.6 3.2A6 6 0 0151 35.6L49 50a8 8 0 01-8 7H30.5a8 8 0 01-6.4-3.2L13.6 39.7a4.4 4.4 0 016.8-5.5L24 38z"/></svg>';
const ETAPES: readonly EtapeGuide[] = ['champignon', 'hyphe'];

/**
 * Premier geste guidé : une main fantôme désigne la cible, qui reste éclairée pendant que le reste
 * s’assombrit. La main ne prend aucun toucher (`pointer-events: none`) : on touche à travers elle.
 */
export class Guide {
  private main = h('div', { class: 'main-fantome cache', 'aria-hidden': 'true', 'data-testid': 'main-fantome', html: MAIN });
  private etape: EtapeGuide | null = null;
  private cible: HTMLElement | null = null;
  private x = -1;
  private y = -1;

  constructor(private app: HTMLElement) {
    app.append(this.main);
  }

  /** Vrai tant que la main est montrée. */
  get actif(): boolean {
    return this.etape !== null;
  }

  /** `etape` : ce qu’il faut montrer (null : rien). `cible` : l’élément désigné, s’il est à l’écran. */
  maj(etape: EtapeGuide | null, cible: HTMLElement | null): void {
    const e = cible?.isConnected ? etape : null;
    const c = e ? cible : null;
    if (e !== this.etape || c !== this.cible) {
      this.cible?.classList.remove('cible-guide');
      c?.classList.add('cible-guide');
      for (const k of ETAPES) basculer(this.app, `guide-${k}`, k === e);
      basculer(this.main, 'cache', e === null);
      // La première Hyphe peut être sous le pli sur un petit téléphone : on l’amène à l’écran.
      if (e === 'hyphe' && e !== this.etape) c?.scrollIntoView({ block: 'center' });
      this.etape = e;
      this.cible = c;
    }
    if (!e || !c) return;
    const r = c.getBoundingClientRect();
    // Champignon : le doigt au cœur du chapeau. Bouton d’achat : vers la droite, sans cacher le prix.
    const x = Math.round(r.left + r.width * (e === 'hyphe' ? 0.78 : 0.5));
    const y = Math.round(r.top + r.height * 0.55);
    if (x === this.x && y === this.y) return;
    this.x = x;
    this.y = y;
    this.main.style.transform = `translate(${x}px, ${y}px)`;
  }
}
