import { acheterProducteur } from '../../core/actions';
import { NB_TIERS, PRODUCTEURS } from '../../core/donnees/producteurs';
import { devis, etageInterdit, multEtage, productions } from '../../core/economie';
import { CONSIGNES, etapeGuide } from '../../core/guide';
import { type Contexte, fmt, manque, type Panneau } from '../contexte';
import { attribut, basculer, desactiver, h, texte } from '../dom';
import { ICONES_TIERS } from '../icones';
import { NOMS_LATINS } from '../planche';

interface Ligne {
  el: HTMLElement;
  possedes: HTMLElement;
  prod: HTMLElement;
  palier: HTMLElement;
  barre: HTMLElement;
  bouton: HTMLButtonElement;
  prix: HTMLElement;
  nombre: HTMLElement;
}

function conseil(c: Contexte): string {
  const e = c.s.e;
  if (e.defiActif) return 'Épreuve en cours : atteins l’objectif pour la surmonter.';
  // Premier geste guidé : la consigne dit la même chose que la main fantôme.
  const etape = etapeGuide(e, c.s.bilan);
  if (etape) return CONSIGNES[etape];
  if ((e.achetes[0] ?? 0) === 0) return CONSIGNES.hyphe;
  if ((e.achetes[1] ?? 0) === 0) return 'Les Rhizomorphes tissent de nouvelles Hyphes. Chaque étage nourrit celui du dessous.';
  if (e.sporulations === 0) return 'Tous les 10 achats d’un même étage, sa production double. Vise la première spore !';
  return '';
}

/** Le réseau : les huit étages du mycélium. */
export class PanneauReseau implements Panneau {
  id = 'reseau';
  titre = 'Réseau';
  icone = ICONES_TIERS[0] ?? '';
  racine: HTMLElement;
  private lignes: Ligne[] = [];
  private modes: HTMLButtonElement[] = [];
  private astuce: HTMLElement;

  constructor(private c: Contexte) {
    this.astuce = h('p', { class: 'astuce' });
    const barreModes = h('div', { class: 'modes', role: 'group', 'aria-label': 'Quantité à acheter' });
    for (const m of [1, 10, 'max'] as const) {
      const b = h('button', { class: 'mode', 'data-mode': String(m), onclick: () => { c.s.e.options.achatMode = m; this.maj(); } }, m === 'max' ? 'Max' : `×${m}`);
      this.modes.push(b);
      barreModes.append(b);
    }
    const liste = h('div', { class: 'liste-etages' });
    for (let t = 0; t < NB_TIERS; t++) liste.append(this.creerLigne(t));
    this.racine = h('div', { class: 'panneau-reseau' }, h('div', { class: 'entete-panneau' }, h('h2', {}, 'Le réseau'), barreModes), this.astuce, liste);
  }

  private creerLigne(t: number): HTMLElement {
    const p = PRODUCTEURS[t];
    const l: Ligne = {
      el: h('article', { class: `etage tier-${t}`, 'data-tier': String(t) }),
      possedes: h('span', { class: 'possedes' }),
      prod: h('span', { class: 'prod' }),
      palier: h('span', { class: 'palier' }),
      barre: h('span', { class: 'remplissage' }),
      bouton: h('button', { class: 'acheter', 'data-testid': `acheter-${t}`, onclick: () => this.acheter(t) }),
      prix: h('span', { class: 'prix' }),
      nombre: h('span', { class: 'nombre' }),
    };
    l.bouton.append(l.nombre, l.prix);
    l.el.append(
      h('div', { class: 'icone', html: ICONES_TIERS[t] ?? '' }),
      h('div', { class: 'infos' },
        h('h3', {}, p?.nom ?? '', h('i', { class: 'latin' }, NOMS_LATINS[t] ?? '')),
        h('p', { class: 'lore' }, p?.lore ?? ''),
        h('div', { class: 'chiffres' }, l.possedes, l.prod),
        h('div', { class: 'jauge', title: 'Progression vers le prochain palier' }, l.barre, l.palier),
      ),
      l.bouton,
    );
    this.lignes.push(l);
    return l.el;
  }

  private acheter(t: number): void {
    const e = this.c.s.e;
    const mode = e.options.achatMode;
    const n = acheterProducteur(e, t, mode === 'max' ? Infinity : mode, this.c.s.bilan);
    if (n > 0) {
      this.c.son.achat();
      this.c.agir();
    }
  }

  refus(b: HTMLElement): string | null {
    const t = this.lignes.findIndex((l) => l.bouton === b);
    if (t < 0) return null;
    const { e, bilan } = this.c.s;
    if (etageInterdit(e, t)) return 'Cet étage ne pousse pas pendant cette épreuve.';
    const mode = e.options.achatMode;
    const cout = mode === 10 ? devis(e, bilan, t, 10).cout : devis(e, bilan, t, 1).cout;
    const nom = PRODUCTEURS[t]?.nom ?? '';
    return manque(this.c, cout - e.nutriments, 'nutriments', mode === 10 ? `10 × ${nom}` : nom);
  }

  visible(): boolean {
    return true;
  }

  alerte(): boolean {
    const e = this.c.s.e;
    return (e.achetes[0] ?? 0) === 0 && e.nutriments >= 10;
  }

  maj(): void {
    const { e, bilan: b } = this.c.s;
    texte(this.astuce, conseil(this.c));
    basculer(this.astuce, 'cache', this.astuce.textContent === '');
    for (const m of this.modes) {
      const actif = m.dataset['mode'] === String(e.options.achatMode);
      basculer(m, 'actif', actif);
      attribut(m, 'aria-pressed', String(actif));
    }
    const prods = productions(e, b);
    const mode = e.options.achatMode;
    this.lignes.forEach((l, t) => {
      const visible = t === 0 || (e.achetes[t - 1] ?? 0) > 0 || (e.achetes[t] ?? 0) > 0;
      basculer(l.el, 'cache', !visible);
      if (!visible) return;
      const interdit = etageInterdit(e, t);
      basculer(l.el, 'interdit', interdit);
      const achetes = e.achetes[t] ?? 0;
      const qte = e.quantites[t] ?? 0;
      texte(l.possedes, qte > achetes + 0.5 ? `${fmt(this.c, qte)} (${achetes} achetés)` : `${achetes} possédé${achetes > 1 ? 's' : ''}`);
      const cible = t === 0 ? 'nutriments' : PRODUCTEURS[t - 1]?.nom.toLowerCase() + 's';
      const sortie = t === 0 ? this.c.s.nps : prods[t] ?? 0;
      texte(l.prod, qte > 0 ? `+${fmt(this.c, sortie)} ${cible}/s` : `×${fmt(this.c, multEtage(e, b, t))}`);
      const reste = 10 - (achetes % 10);
      texte(l.palier, `encore ${reste} pour ×${b.palier.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}`);
      l.barre.style.width = `${((achetes % 10) / 10) * 100}%`;
      const d = devis(e, b, t, mode === 'max' ? Infinity : mode);
      const un = devis(e, b, t, 1);
      const nombre = mode === 'max' ? Math.max(1, d.nombre) : mode;
      const cout = mode === 'max' && d.nombre === 0 ? un.cout : d.cout;
      // Étage interdit par l’épreuve : le bouton le dit en toutes lettres (pas seulement en gris).
      texte(l.nombre, interdit ? 'Épreuve' : `+${nombre}`);
      texte(l.prix, interdit ? 'Interdit' : fmt(this.c, cout));
      // Le bouton n’affiche que « +1 » et un prix : on dit au lecteur d’écran ce qu’il achète.
      attribut(l.bouton, 'aria-label', interdit ? `${PRODUCTEURS[t]?.nom ?? ''} : interdit par l’épreuve` : `Acheter ${nombre} ${PRODUCTEURS[t]?.nom ?? ''} pour ${l.prix.textContent ?? ''} nutriments`);
      desactiver(l.bouton, interdit || cout > e.nutriments);
    });
  }
}
