import { acheterAmbre, coutAmbre } from '../../core/actions';
import { AMBRE } from '../../core/donnees/ambre';
import { EQ } from '../../core/equilibrage';
import { fleurir, gainAmbre } from '../../core/prestige';
import { type Contexte, fmt, manque, type Panneau } from '../contexte';
import { basculer, desactiver, h, texte } from '../dom';
import { ICONE_AMBRE } from '../icones';

/** La Floraison : deuxième couche de prestige, payée en ambre. */
export class PanneauFloraison implements Panneau {
  id = 'floraison';
  titre = 'Floraison';
  icone = ICONE_AMBRE;
  racine: HTMLElement;
  private bouton: HTMLButtonElement;
  private gain = h('strong', {});
  private detail = h('p', { class: 'detail' });
  private solde = h('p', { class: 'solde' });
  private lignes = new Map<string, { el: HTMLElement; niveau: HTMLElement; b: HTMLButtonElement }>();

  constructor(private c: Contexte) {
    this.bouton = h('button', { class: 'prestige ambre', 'data-testid': 'fleurir', onclick: () => void this.fleurir() }, 'Fleurir ', this.gain);
    const liste = h('div', { class: 'liste-ambre' });
    for (const a of AMBRE) {
      const niveau = h('span', { class: 'niveau' });
      const b = h('button', { class: 'acheter', onclick: () => { if (acheterAmbre(c.s.e, a.id)) { c.son.achat(); c.agir(); } } });
      const el = h('article', { class: 'ligne-ambre' }, h('div', {}, h('h3', {}, a.nom, ' ', niveau), h('p', {}, a.texte)), b);
      this.lignes.set(a.id, { el, niveau, b });
      liste.append(el);
    }
    this.racine = h('div', {},
      h('section', { class: 'carte-prestige ambre' },
        h('div', { class: 'texte-prestige' }, h('h2', {}, 'Floraison'),
          h('p', {}, 'La forêt fleurit d’un coup. Spores, talents et cycle repartent de zéro ; l’ambre récoltée achète des bienfaits durables et ouvre une nouvelle épreuve à chaque Floraison.'),
          this.detail),
        this.bouton),
      this.solde, liste);
  }

  private async fleurir(): Promise<void> {
    const e = this.c.s.e;
    const g = gainAmbre(e, this.c.s.bilan);
    if (g < 1) return;
    if (e.floraisons === 0 && !(await this.c.confirmer('Première Floraison', `Les spores et l’arbre des spores vont se changer en ${fmt(this.c, g)} ambre. Tout le reste repart de zéro.`, 'Faire fleurir la forêt'))) return;
    const avant = { duree: e.stats.tempsFloraison, reserve: e.ambre };
    fleurir(e);
    this.c.feter({ genre: 'floraison', gain: g, ...avant });
    this.c.agir();
  }

  refus(b: HTMLElement): string | null {
    const e = this.c.s.e;
    if (b === this.bouton) return this.detail.textContent;
    const a = AMBRE.find((x) => this.lignes.get(x.id)?.b === b);
    if (!a) return null;
    const n = e.niveauxAmbre[a.id] ?? 0;
    return n >= a.max ? `${a.nom} : bienfait déjà au maximum.` : manque(this.c, coutAmbre(a, n) - e.ambre, 'ambre', a.nom);
  }

  visible(): boolean {
    const e = this.c.s.e;
    return e.floraisons > 0 || e.renouveaux > 0 || e.totalFloraison >= EQ.seuilAmbre * 1e-12;
  }

  alerte(): boolean {
    const e = this.c.s.e;
    return gainAmbre(e, this.c.s.bilan) >= Math.max(1, e.ambre) || AMBRE.some((a) => (e.niveauxAmbre[a.id] ?? 0) < a.max && e.ambre >= coutAmbre(a, e.niveauxAmbre[a.id] ?? 0));
  }

  maj(): void {
    const e = this.c.s.e;
    const g = gainAmbre(e, this.c.s.bilan);
    texte(this.gain, g >= 1 ? `+${fmt(this.c, g)}` : '');
    desactiver(this.bouton, g < 1 || !!e.defiActif);
    texte(this.detail, e.defiActif
      ? 'Impossible de fleurir pendant une épreuve.'
      : g < 1
        ? `Récolte ${fmt(this.c, EQ.seuilAmbre)} nutriments depuis la dernière Floraison (${fmt(this.c, e.totalFloraison)} pour l’instant).`
        : `${e.floraisons} Floraison${e.floraisons > 1 ? 's' : ''} jusqu’ici.`);
    texte(this.solde, `${fmt(this.c, e.ambre)} ambre`);
    for (const a of AMBRE) {
      const l = this.lignes.get(a.id);
      if (!l) continue;
      const n = e.niveauxAmbre[a.id] ?? 0;
      const max = n >= a.max;
      texte(l.niveau, a.max > 1 ? `${n}/${a.max}` : max ? '✓' : '');
      texte(l.b, max ? 'Acquis' : `${fmt(this.c, coutAmbre(a, n))} ambre`);
      desactiver(l.b, max || e.ambre < coutAmbre(a, n));
      basculer(l.el, 'max', max);
    }
  }
}
