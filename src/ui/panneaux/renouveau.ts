import { acheterEternel } from '../../core/actions';
import { ETERNELS } from '../../core/donnees/eternels';
import { EQ } from '../../core/equilibrage';
import { gainGraines, renaitre } from '../../core/prestige';
import { type Contexte, fmt, manque, type Panneau } from '../contexte';
import { basculer, desactiver, h, texte } from '../dom';
import { ICONE_GRAINE } from '../icones';

/** Le Renouveau : la forêt meurt et renaît ; graines d’éternité et éveil final. */
export class PanneauRenouveau implements Panneau {
  id = 'renouveau';
  titre = 'Renouveau';
  icone = ICONE_GRAINE;
  racine: HTMLElement;
  private bouton: HTMLButtonElement;
  private gain = h('strong', {});
  private detail = h('p', { class: 'detail' });
  private solde = h('p', { class: 'solde' });
  private lignes = new Map<string, { el: HTMLElement; b: HTMLButtonElement }>();

  constructor(private c: Contexte, private surEveil: () => void) {
    this.bouton = h('button', { class: 'prestige graine', 'data-testid': 'renaitre', onclick: () => void this.renaitre() }, 'Renaître ', this.gain);
    const liste = h('div', { class: 'liste-ambre' });
    for (const x of ETERNELS) {
      const final = x.id === 'eveil';
      const b = h('button', { class: final ? 'prestige graine' : 'acheter', 'data-eternel': x.id, onclick: () => this.acheter(x.id) });
      const el = h('article', { class: `ligne-ambre eternel${final ? ' final' : ''}` }, h('div', {}, h('h3', {}, x.nom), h('p', {}, x.texte)), b);
      this.lignes.set(x.id, { el, b });
      liste.append(el);
    }
    this.racine = h('div', {},
      h('section', { class: 'carte-prestige graine' },
        h('div', { class: 'texte-prestige' }, h('h2', {}, 'Renouveau'),
          h('p', {}, 'La vieille forêt retourne à la terre et une nouvelle pousse sur ses racines. Ambre, spores et cycle repartent de zéro ; les graines d’éternité, elles, ne se perdent jamais. Les épreuves surmontées restent acquises.'),
          this.detail),
        this.bouton),
      this.solde, liste);
  }

  private acheter(id: string): void {
    const e = this.c.s.e;
    if (!acheterEternel(e, id)) return;
    this.c.son.prestige();
    this.c.agir();
    if (e.fini) this.surEveil();
  }

  private async renaitre(): Promise<void> {
    const e = this.c.s.e;
    const g = gainGraines(e, this.c.s.bilan);
    if (g < 1) return;
    if (e.renouveaux === 0 && !(await this.c.confirmer('Premier Renouveau', `La forêt entière va renaître. Tu gagnes ${fmt(this.c, g)} graine${g > 1 ? 's' : ''} d’éternité ; l’ambre et ses bienfaits sont perdus.`, 'Renaître'))) return;
    const avant = { duree: e.stats.tempsRenouveau, reserve: e.graines };
    renaitre(e);
    this.c.feter({ genre: 'renouveau', gain: g, ...avant });
    this.c.agir();
  }

  refus(b: HTMLElement): string | null {
    const e = this.c.s.e;
    if (b === this.bouton) return this.detail.textContent;
    const x = ETERNELS.find((y) => this.lignes.get(y.id)?.b === b);
    if (!x) return null;
    if (e.eternels.includes(x.id)) return `${x.nom} : déjà acquis.`;
    if (x.requiertDefis && e.defisFinis.length < x.requiertDefis) return `Il faut d’abord surmonter les ${x.requiertDefis} épreuves (${e.defisFinis.length} pour l’instant).`;
    return manque(this.c, x.cout - e.graines, 'graines', x.nom);
  }

  visible(): boolean {
    const e = this.c.s.e;
    return e.renouveaux > 0 || e.graines > 0 || e.totalRenouveau >= EQ.seuilGraine * 1e-40;
  }

  alerte(): boolean {
    const e = this.c.s.e;
    return gainGraines(e, this.c.s.bilan) >= Math.max(1, e.graines) || ETERNELS.some((x) => !e.eternels.includes(x.id) && e.graines >= x.cout);
  }

  maj(): void {
    const e = this.c.s.e;
    const g = gainGraines(e, this.c.s.bilan);
    texte(this.gain, g >= 1 ? `+${fmt(this.c, g)}` : '');
    desactiver(this.bouton, g < 1);
    texte(this.detail, g < 1 ? `Récolte ${fmt(this.c, EQ.seuilGraine)} nutriments depuis le dernier Renouveau (${fmt(this.c, e.totalRenouveau)} pour l’instant).` : `${e.renouveaux} Renouveau${e.renouveaux > 1 ? 'x' : ''} jusqu’ici.`);
    texte(this.solde, `${fmt(this.c, e.graines)} ${e.graines >= 2 ? 'graines' : 'graine'} d’éternité · épreuves surmontées : ${e.defisFinis.length}/8`);
    for (const x of ETERNELS) {
      const l = this.lignes.get(x.id);
      if (!l) continue;
      const pris = e.eternels.includes(x.id);
      const bloque = !!x.requiertDefis && e.defisFinis.length < x.requiertDefis;
      texte(l.b, pris ? 'Acquis' : bloque ? `${x.requiertDefis} épreuves requises` : `${fmt(this.c, x.cout)} graines`);
      desactiver(l.b, pris || bloque || e.graines < x.cout);
      basculer(l.el, 'max', pris);
    }
  }
}
