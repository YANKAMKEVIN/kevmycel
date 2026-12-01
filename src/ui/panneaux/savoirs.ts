import { acheterAmelioration, acheterToutesAmeliorations, ameliorationVisible } from '../../core/actions';
import { sansAmeliorations } from '../../core/bilan';
import { AMELIORATIONS } from '../../core/donnees/ameliorations';
import { type Contexte, fmt, manque, type Panneau } from '../contexte';
import { basculer, desactiver, h, texte } from '../dom';
import { ICONE_SAVOIR } from '../icones';

/** Les savoirs du sol : améliorations payées en nutriments. */
export class PanneauSavoirs implements Panneau {
  id = 'savoirs';
  titre = 'Savoirs';
  icone = ICONE_SAVOIR;
  racine: HTMLElement;
  private grille = h('div', { class: 'grille-cartes' });
  private vide = h('p', { class: 'vide' });
  private toutBtn: HTMLButtonElement;
  private cartes = new Map<string, { el: HTMLElement; b: HTMLButtonElement }>();
  private signature = '';

  constructor(private c: Contexte) {
    this.toutBtn = h('button', { class: 'secondaire', onclick: () => { if (acheterToutesAmeliorations(c.s.e) > 0) { c.son.achat(); c.agir(); } } }, 'Tout apprendre');
    this.racine = h('div', {}, h('div', { class: 'entete-panneau' }, h('h2', {}, 'Savoirs du sol'), this.toutBtn), this.vide, this.grille);
  }

  refus(b: HTMLElement): string | null {
    if (b === this.toutBtn) return 'Aucun savoir à ta portée pour l’instant.';
    const a = AMELIORATIONS.find((x) => this.cartes.get(x.id)?.b === b);
    return a ? manque(this.c, a.cout - this.c.s.e.nutriments, 'nutriments', a.nom) : null;
  }

  visible(): boolean {
    const e = this.c.s.e;
    return e.ameliorations.length > 0 || e.totalTout >= 200 || e.sporulations > 0;
  }

  alerte(): boolean {
    const e = this.c.s.e;
    return AMELIORATIONS.some((a) => ameliorationVisible(e, a) && e.nutriments >= a.cout);
  }

  maj(): void {
    const e = this.c.s.e;
    const visibles = AMELIORATIONS.filter((a) => ameliorationVisible(e, a)).slice(0, 18);
    const sig = visibles.map((a) => a.id).join(',');
    if (sig !== this.signature) {
      this.signature = sig;
      // La grille est reconstruite : le focus reste sur la même carte, ou, si elle vient d’être apprise,
      // passe à celle qui prend sa place (au clavier, il retomberait sinon au début de la page).
      const ids = [...this.cartes.keys()];
      const ancien = ids.findIndex((id) => this.cartes.get(id)?.b === document.activeElement);
      const idFocus = ids[ancien];
      this.grille.replaceChildren();
      this.cartes.clear();
      for (const a of visibles) {
        const b = h('button', { class: 'acheter', onclick: () => { if (acheterAmelioration(e, a.id)) { this.c.son.achat(); this.c.agir(); } } }, fmt(this.c, a.cout));
        const el = h('article', { class: 'carte savoir' }, h('h3', {}, a.nom), h('p', {}, a.texte), b);
        this.cartes.set(a.id, { el, b });
        this.grille.append(el);
      }
      if (idFocus !== undefined) {
        const boutons = [...this.cartes.values()];
        (this.cartes.get(idFocus)?.b ?? boutons[Math.min(ancien, boutons.length - 1)]?.b ?? this.toutBtn).focus();
      }
    }
    for (const a of visibles) {
      const carte = this.cartes.get(a.id);
      if (!carte) continue;
      desactiver(carte.b, e.nutriments < a.cout);
      basculer(carte.el, 'abordable', e.nutriments >= a.cout);
    }
    const msg = sansAmeliorations(e)
      ? 'Les savoirs sont scellés pendant cette épreuve.'
      : visibles.length === 0
        ? `${e.ameliorations.length} savoirs appris. D’autres se révéleront quand ton réseau grandira.`
        : '';
    texte(this.vide, msg);
    basculer(this.vide, 'cache', msg === '');
    desactiver(this.toutBtn, !visibles.some((a) => e.nutriments >= a.cout));
  }
}
