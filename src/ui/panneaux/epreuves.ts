import { DEFIS } from '../../core/donnees/defis';
import { entrerDefi, epreuveVisible, epreuvesDebloquees, quitterDefi } from '../../core/prestige';
import { type Contexte, fmt, type Panneau } from '../contexte';
import { basculer, desactiver, h, texte } from '../dom';
import { ICONE_EPREUVE } from '../icones';

/** Les épreuves : cycles sous contrainte, récompenses permanentes. */
export class PanneauEpreuves implements Panneau {
  id = 'epreuves';
  titre = 'Épreuves';
  icone = ICONE_EPREUVE;
  racine: HTMLElement;
  private cartes = new Map<string, { el: HTMLElement; b: HTMLButtonElement; barre: HTMLElement; etat: HTMLElement }>();

  constructor(private c: Contexte) {
    const grille = h('div', { class: 'grille-cartes epreuves' });
    for (const d of DEFIS) {
      const b = h('button', { class: 'acheter', 'data-defi': d.id, onclick: () => void this.basculer(d.id) });
      const barre = h('span', { class: 'remplissage' });
      const etat = h('p', { class: 'etat' });
      const el = h('article', { class: 'carte epreuve' },
        h('h3', {}, d.nom), h('p', {}, d.texte),
        h('p', { class: 'objectif' }, `Objectif : ${fmt(c, d.objectif)} nutriments dans le cycle`),
        h('p', { class: 'recompense' }, `Récompense : ${d.recompense}`),
        h('div', { class: 'jauge' }, barre), etat, b);
      this.cartes.set(d.id, { el, b, barre, etat });
      grille.append(el);
    }
    this.racine = h('div', {}, h('h2', {}, 'Épreuves'),
      h('p', { class: 'astuce' }, 'Entrer dans une épreuve sacrifie le cycle en cours. Atteins l’objectif pour gagner sa récompense à jamais. Les 8 épreuves sont nécessaires pour éveiller l’Arbre-Monde.'),
      grille);
  }

  private async basculer(id: (typeof DEFIS)[number]['id']): Promise<void> {
    const e = this.c.s.e;
    if (e.defiActif === id) {
      if (await this.c.confirmer('Abandonner l’épreuve', 'Le cycle en cours sera perdu, sans récompense.', 'Abandonner')) {
        quitterDefi(e);
        this.c.agir();
      }
      return;
    }
    if (!(await this.c.confirmer('Entrer dans l’épreuve', 'Ton cycle actuel va repartir de zéro, sans spores. Prêt ?', 'Entrer'))) return;
    if (entrerDefi(e, id)) this.c.agir();
  }

  refus(b: HTMLElement): string | null {
    const e = this.c.s.e;
    const d = DEFIS.find((x) => this.cartes.get(x.id)?.b === b);
    if (!d) return null;
    return e.defisFinis.includes(d.id) ? `${d.nom} est déjà surmontée : sa récompense est acquise.` : 'Termine ou abandonne d’abord l’épreuve en cours.';
  }

  visible(): boolean {
    return epreuvesDebloquees(this.c.s.e);
  }

  alerte(): boolean {
    return false;
  }

  maj(): void {
    const e = this.c.s.e;
    for (const d of DEFIS) {
      const x = this.cartes.get(d.id);
      if (!x) continue;
      const vis = epreuveVisible(e, d.id);
      basculer(x.el, 'cache', !vis);
      const fini = e.defisFinis.includes(d.id);
      const actif = e.defiActif === d.id;
      basculer(x.el, 'fini', fini);
      basculer(x.el, 'actif', actif);
      const p = actif ? Math.min(1, Math.log10(Math.max(1, e.totalRun)) / Math.log10(d.objectif)) : fini ? 1 : 0;
      x.barre.style.width = `${p * 100}%`;
      texte(x.etat, fini ? 'Surmontée ✓' : actif ? `En cours : ${fmt(this.c, e.totalRun)} / ${fmt(this.c, d.objectif)}` : '');
      texte(x.b, fini ? 'Surmontée' : actif ? 'Abandonner' : 'Entrer');
      desactiver(x.b, fini || (!!e.defiActif && !actif));
    }
  }
}
