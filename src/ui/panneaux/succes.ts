import { BONUS_SUCCES, SUCCES } from '../../core/donnees/succes';
import { type Contexte, fmtMult, type Panneau } from '../contexte';
import { basculer, h, texte } from '../dom';
import { ICONE_SUCCES } from '../icones';

export class PanneauSucces implements Panneau {
  id = 'succes';
  titre = 'Succès';
  icone = ICONE_SUCCES;
  racine: HTMLElement;
  private resume = h('p', { class: 'solde' });
  private badges = new Map<string, HTMLElement>();

  constructor(private c: Contexte) {
    const grille = h('div', { class: 'grille-badges' });
    for (const s of SUCCES) {
      const el = h('article', { class: 'badge', title: s.texte }, h('h3', {}, s.nom), h('p', {}, s.texte));
      this.badges.set(s.id, el);
      grille.append(el);
    }
    this.racine = h('div', {}, h('h2', {}, 'Succès'), this.resume, grille);
  }

  visible(): boolean {
    return this.c.s.e.succes.length > 0;
  }

  alerte(): boolean {
    return false;
  }

  maj(): void {
    const e = this.c.s.e;
    texte(this.resume, `${e.succes.length}/${SUCCES.length} succès · production ${fmtMult(this.c, (1 + BONUS_SUCCES) ** e.succes.length)}`);
    for (const s of SUCCES) basculer(this.badges.get(s.id), 'obtenu', e.succes.includes(s.id));
  }
}
