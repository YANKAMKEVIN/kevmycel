import { acheterTalent, acheterTousTalents, talentDisponible } from '../../core/actions';
import { TALENTS } from '../../core/donnees/talents';
import { EQ } from '../../core/equilibrage';
import { formaterDuree } from '../../core/nombres';
import { gainSpores, sporuler } from '../../core/prestige';
import { type Contexte, fmt, manque, type Panneau } from '../contexte';
import { basculer, desactiver, h, texte } from '../dom';
import { ICONE_SPORE } from '../icones';

const COL = 92;
const LIG = 86;

/** La sporulation et l’arbre des spores. */
export class PanneauSpores implements Panneau {
  id = 'spores';
  titre = 'Spores';
  icone = ICONE_SPORE;
  racine: HTMLElement;
  private bouton: HTMLButtonElement;
  private gain = h('strong', {});
  private detail = h('p', { class: 'detail' });
  private solde = h('p', { class: 'solde' });
  private noeuds = new Map<string, HTMLButtonElement>();
  private liens: { el: SVGPathElement; de: string; a: string }[] = [];
  private toutBtn: HTMLButtonElement;

  constructor(private c: Contexte) {
    this.bouton = h('button', { class: 'prestige spores', 'data-testid': 'sporuler', onclick: () => void this.sporuler() }, 'Sporuler ', this.gain);
    this.toutBtn = h('button', { class: 'secondaire', onclick: () => { if (acheterTousTalents(c.s.e) > 0) { c.son.achat(); c.agir(); } } }, 'Tout éveiller');
    const carte = h('section', { class: 'carte-prestige violet' },
      h('div', { class: 'texte-prestige' }, h('h2', {}, 'Sporulation'),
        h('p', {}, 'Libère des spores dans le vent. Le réseau recommence à zéro, mais chaque spore non dépensée donne un bonus de production, et l’arbre des spores ouvre de nouveaux savoirs.'),
        this.detail),
      this.bouton);
    const largeur = 5 * COL;
    const hauteur = 8 * LIG;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${largeur} ${hauteur}`);
    svg.setAttribute('class', 'liens');
    const arbre = h('div', { class: 'arbre', style: `aspect-ratio:${largeur}/${hauteur}` });
    arbre.append(svg);
    for (const t of TALENTS) {
      for (const p of t.parents) {
        const par = TALENTS.find((x) => x.id === p);
        if (!par) continue;
        const el = document.createElementNS(ns, 'path');
        const x1 = par.col * COL + COL / 2, y1 = par.ligne * LIG + LIG / 2, x2 = t.col * COL + COL / 2, y2 = t.ligne * LIG + LIG / 2;
        el.setAttribute('d', `M${x1} ${y1} C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2}`);
        svg.append(el);
        this.liens.push({ el, de: p, a: t.id });
      }
      const b = h('button', {
        class: 'noeud', style: `left:${((t.col + 0.5) / 5) * 100}%;top:${((t.ligne + 0.5) / 8) * 100}%`,
        'data-talent': t.id, title: `${t.nom} : ${t.texte}`,
        onclick: () => { if (acheterTalent(c.s.e, t.id)) { c.son.achat(); c.agir(); } },
      }, h('span', { class: 'nom' }, t.nom), h('span', { class: 'cout' }, `${t.cout} ✦`));
      this.noeuds.set(t.id, b);
      arbre.append(b);
    }
    this.racine = h('div', {}, carte,
      h('div', { class: 'entete-panneau' }, h('h2', {}, 'Arbre des spores'), this.toutBtn),
      this.solde, arbre);
  }

  private async sporuler(): Promise<void> {
    const e = this.c.s.e;
    const g = gainSpores(e, this.c.s.bilan);
    if (g < 1) return;
    if (e.sporulations === 0 && !(await this.c.confirmer('Première sporulation', `Ton réseau va se dissoudre pour libérer ${fmt(this.c, g)} spore${g > 1 ? 's' : ''}. Les étages et les savoirs repartent de zéro, les spores restent.`, 'Libérer les spores'))) return;
    const avant = { duree: e.stats.tempsRun, reserve: e.spores };
    sporuler(e);
    this.c.feter({ genre: 'sporulation', gain: g, ...avant });
    this.c.agir();
  }

  refus(b: HTMLElement): string | null {
    const e = this.c.s.e;
    if (b === this.bouton) return this.detail.textContent;
    if (b === this.toutBtn) return 'Aucun talent à ta portée pour l’instant.';
    const t = TALENTS.find((x) => this.noeuds.get(x.id) === b);
    if (!t) return null;
    if (e.talents.includes(t.id)) return `${t.nom} est déjà éveillé.`;
    const parent = t.parents.map((p) => TALENTS.find((x) => x.id === p)).find((p) => p && !e.talents.includes(p.id));
    if (parent) return `Éveille d’abord ${parent.nom}.`;
    return manque(this.c, t.cout - e.spores, 'spores', t.nom);
  }

  visible(): boolean {
    const e = this.c.s.e;
    return e.sporulations > 0 || e.spores > 0 || e.floraisons > 0 || e.renouveaux > 0 || e.totalRun >= EQ.seuilSpore * 1e-3;
  }

  alerte(): boolean {
    const e = this.c.s.e;
    return gainSpores(e, this.c.s.bilan) >= Math.max(1, e.spores) || TALENTS.some((t) => talentDisponible(e, t) && e.spores >= t.cout);
  }

  maj(): void {
    const e = this.c.s.e;
    const b = this.c.s.bilan;
    const g = gainSpores(e, b);
    texte(this.gain, g >= 1 ? `+${fmt(this.c, g)}` : '');
    desactiver(this.bouton, g < 1);
    const prochaine = EQ.seuilSpore * ((g + 1) / b.spores) ** EQ.racineSpore;
    const vitesse = this.c.s.nps;
    const attente = vitesse > 0 ? (prochaine - e.totalRun) / vitesse : Infinity;
    texte(this.detail, g < 1
      ? `Récolte ${fmt(this.c, EQ.seuilSpore)} nutriments dans ce cycle pour ta première spore (${fmt(this.c, e.totalRun)} pour l’instant).`
      : `Spore suivante à ${fmt(this.c, prochaine)} nutriments${!Number.isFinite(attente) ? '' : attente < 1 ? ', dans un instant' : `, dans ${formaterDuree(attente)} environ`}.`);
    const bonus = e.defiActif === 'brouillard' ? 0 : e.spores * b.bonusSpore * 100;
    texte(this.solde, `${fmt(this.c, e.spores)} spores en réserve : +${fmt(this.c, bonus)} % de production.${e.defiActif === 'brouillard' ? ' (Brouillard : sans effet)' : ''}`);
    for (const t of TALENTS) {
      const n = this.noeuds.get(t.id);
      if (!n) continue;
      const acquis = e.talents.includes(t.id);
      const dispo = talentDisponible(e, t);
      basculer(n, 'acquis', acquis);
      basculer(n, 'dispo', dispo);
      basculer(n, 'abordable', dispo && e.spores >= t.cout);
      desactiver(n, !dispo || e.spores < t.cout);
    }
    for (const l of this.liens) l.el.classList.toggle('actif', e.talents.includes(l.de) && e.talents.includes(l.a));
    desactiver(this.toutBtn, !TALENTS.some((t) => talentDisponible(e, t) && e.spores >= t.cout));
  }
}
